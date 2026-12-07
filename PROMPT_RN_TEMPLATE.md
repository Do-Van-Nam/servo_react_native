## Bối cảnh

Bạn là senior React Native engineer. Nhiệm vụ: từ file thiết kế `[Servo nhà hàng UIUX (1).zip]` (export từ Claude Design), dựng **một dự án React Native hoàn chỉnh, chuẩn production, theo Clean Architecture**, code **đầy đủ tất cả các màn hình** trong thiết kế. Dự án này còn được dùng làm **template mẫu** cho các dự án sau, nên mọi cấu hình nền tảng (thông báo, router, design token, network, i18n, env, CI…) phải hoàn chỉnh, có tài liệu và dễ tái sử dụng.

- Tên app: `[Tên App]` — bundle id / package: `[com.company.app]`
- Ngôn ngữ UI: `[vi (mặc định), en]`
- Backend: `[chưa có → dùng mock API / có → base URL: ...]`
- Nền tảng: iOS + Android

## Nguyên tắc làm việc

1. **Không đoán phiên bản thư viện.** Trước khi cài, kiểm tra bản stable mới nhất và tài liệu chính thức. Ưu tiên `npx expo install` để lấy bản tương thích với SDK.
2. Làm theo **từng phase** bên dưới. Hết mỗi phase phải chạy `typecheck`, `lint`, `test` và sửa hết lỗi, rồi **commit** (Conventional Commits) trước khi sang phase tiếp theo.
3. Không để lại `any`, `// TODO` trống, code chết hay `console.log`. Nếu có chỗ buộc phải tạm thời (ví dụ API thật chưa có), ghi vào `docs/DECISIONS.md`.
4. Gặp chỗ thiết kế mơ hồ (thiếu state, thiếu màn, thiếu luồng) thì ghi giả định vào `docs/DESIGN_ANALYSIS.md` rồi đi tiếp, **không dừng lại hỏi** trừ khi quyết định đó khó đảo ngược.
5. UI phải bám sát thiết kế: khoảng cách, màu, font, bo góc, shadow, icon, trạng thái (loading / empty / error / disabled / pressed).

## Tech stack (đã chốt)

| Hạng mục | Lựa chọn |
|---|---|
| Framework | Expo (SDK stable mới nhất), New Architecture, Dev Client, CNG (`expo prebuild`), TypeScript `strict` |
| Router | Expo Router (typed routes), auth guard bằng `Stack.Protected` |
| Server state | TanStack Query (kèm persist cache) |
| Client state | Zustand (persist qua MMKV) |
| Network | Axios + interceptor (auth header, refresh token có hàng đợi, retry, map lỗi) + Zod validate response |
| Form | react-hook-form + zod |
| Styling / theme | react-native-unistyles v3 dựa trên design token (light/dark). Nếu không tương thích SDK thì dùng `StyleSheet` + ThemeProvider tự viết; ghi lý do vào DECISIONS.md |
| Storage | react-native-mmkv (prefs, cache), expo-secure-store (token) |
| Thông báo | expo-notifications (FCM/APNs) |
| i18n | i18next + react-i18next + expo-localization |
| Animation / gesture | react-native-reanimated, react-native-gesture-handler |
| List / ảnh | @shopify/flash-list, expo-image |
| Monitoring | Sentry (`@sentry/react-native`) đặt sau abstraction `ErrorReporter` |
| Test | Jest + React Native Testing Library, MSW cho mock API, Maestro cho E2E |
| Chất lượng code | ESLint flat config + Prettier, `eslint-plugin-boundaries` (chặn import sai tầng), husky + lint-staged + commitlint |
| Build / release | EAS Build (profile: development / staging / production), EAS Update (OTA, channel theo môi trường) |
| CI | GitHub Actions: install → typecheck → lint → test; workflow build EAS chạy thủ công |

## Kiến trúc: Clean Architecture + feature-first

```
src/
  app/                      # Expo Router — CHỈ là route mỏng, import screen từ features
    (auth)/  (main)/  _layout.tsx  +not-found.tsx
  core/                     # Hạ tầng dùng chung, không biết gì về feature
    config/                 # env (validate bằng zod), constants
    di/                     # composition root: khởi tạo datasource, repository, use case
    network/                # http client, interceptors, ApiError, mapping lỗi
    storage/                # KeyValueStorage (MMKV), SecureStorage
    notifications/          # service, handlers, channels, deep-link mapping
    navigation/             # linking config, route helpers, navigation từ ngoài React
    i18n/  analytics/  error/  logger/
    utils/  types/          # Result<T, E>, AppError, ...
  design-system/
    tokens/                 # colors, typography, spacing, radius, shadow, motion, zIndex
    theme/                  # light/dark theme, ThemeProvider / unistyles config
    components/             # Button, Text, Input, Card, AppBar, BottomSheet, Toast, Skeleton, EmptyState, ErrorView, ...
    icons/
  features/
    <feature>/
      domain/               # entities, repository interfaces, use cases — TS thuần, không import React/RN/axios
      data/                 # DTO (zod schema), mappers, remote/local datasources, repository impl
      presentation/         # screens, components, hooks (useXxxViewModel), query keys
      index.ts              # public API của feature
  shared/                   # hooks/components dùng chung giữa các feature nhưng không thuộc design system
```

Quy tắc phụ thuộc (ép bằng eslint-plugin-boundaries):
- `domain` không import gì ngoài `core/utils`, `core/types`.
- `data` → `domain`, `core`.
- `presentation` → `domain` (qua use case / hook), `design-system`, `core`. **Không** import trực tiếp `data`.
- Feature không import nội bộ feature khác, chỉ qua `index.ts`.
- `app/` chỉ import từ `features/*/index.ts` và `core/navigation`.
- Use case trả về `Result<T, AppError>`, không throw ra presentation.
- Inject dependency qua composition root ở `core/di` và React context/hook (`useUseCases()`), không dùng singleton import thẳng.

## Phase 0 — Phân tích thiết kế (chỉ đọc, chưa code)

1. Giải nén `[design.zip]` vào `design/` (thêm vào `.gitignore` nếu nặng). Đọc toàn bộ file (HTML/JSX/CSS/ảnh).
2. Viết `docs/DESIGN_ANALYSIS.md` gồm:
   - Danh sách **tất cả màn hình**, mỗi màn có: tên, route dự kiến, feature thuộc về, dữ liệu cần, các state UI, hành động người dùng.
   - Sơ đồ điều hướng (mermaid): auth flow, tab, stack, modal, deep link.
   - **Design token** trích từ thiết kế: bảng màu (map sang tên semantic như `bg.primary`, `text.secondary`, `border.subtle`, `brand.500`…), typography scale, spacing scale, radius, shadow/elevation, icon set, font cần nhúng.
   - Danh sách component dùng chung cần xây trong design system.
   - Entity và API endpoint dự kiến cho từng feature.
   - Giả định và chỗ thiếu trong thiết kế.
3. Trình bày kế hoạch và chờ tôi duyệt rồi mới sang Phase 1.

## Phase 1 — Khởi tạo nền tảng

- Tạo dự án Expo TypeScript, cấu trúc thư mục như trên, path alias `@/*`.
- `app.config.ts` động theo `APP_ENV` (development / staging / production): tên app, bundle id, icon, scheme khác nhau theo môi trường. File `.env.example` có đủ biến, validate env bằng zod lúc khởi động.
- `eas.json` với 3 profile, channel EAS Update tương ứng.
- ESLint, Prettier, boundaries rules, husky, lint-staged, commitlint, `tsc --noEmit`.
- Script `package.json`: `start`, `ios`, `android`, `typecheck`, `lint`, `lint:fix`, `test`, `test:watch`, `e2e`, `prebuild:clean`, `build:dev|staging|prod`.
- Font (expo-font), splash screen (giữ splash đến khi bootstrap xong), app icon / adaptive icon.

## Phase 2 — Design system

- Sinh token từ Phase 0 vào `design-system/tokens`, tách **primitive** (palette) và **semantic** (dùng trong component). Có theme light/dark, theo hệ thống và cho người dùng tự chọn (lưu MMKV).
- Component dùng chung, đủ variant/size/state, hỗ trợ accessibility (`accessibilityRole`, label, hit slop, dynamic type ở mức hợp lý). Không hardcode màu hay số trong component.
- Toast / snackbar global, Dialog / BottomSheet global gọi được từ bất kỳ đâu.
- Màn `/_dev/design-system` (chỉ có ở môi trường development) hiển thị toàn bộ token và component.

## Phase 3 — Core infrastructure

- **Network**: `HttpClient` interface + Axios impl; interceptor gắn token, refresh token khi 401 (hàng đợi request, chỉ refresh 1 lần, refresh thất bại thì logout), timeout, retry có backoff cho lỗi mạng/5xx, map mọi lỗi sang `AppError` (network, timeout, unauthorized, forbidden, notFound, validation, server, unknown).
- **Mock API**: MSW handlers cho mọi endpoint, bật bằng env `USE_MOCK_API=true` để app chạy đầy đủ khi chưa có backend.
- **Auth**: session store (Zustand), token ở SecureStore, bootstrap khôi phục session, route guard.
- **TanStack Query**: query client có cấu hình mặc định, query key factory theo feature, `onlineManager` nối NetInfo, `focusManager` nối AppState, persist cache.
- **Lỗi**: ErrorBoundary toàn cục + theo màn, `ErrorReporter` (Sentry), `Logger` (tắt ở production).
- **i18n**: namespace theo feature, typed keys, đổi ngôn ngữ runtime.
- **Analytics**: interface `Analytics` + impl console (dev) để sau thay provider thật; tự log screen view từ router.
- Banner offline, cập nhật OTA (kiểm tra update khi mở app, có tuỳ chọn ép cập nhật).

## Phase 4 — Router & deep link

- Cấu trúc Expo Router theo sơ đồ ở Phase 0: group `(auth)`, `(main)` với tabs, stack lồng nhau, modal.
- Typed routes; helper `navigate()` dùng được ngoài component (cho notification handler).
- Deep link qua custom scheme `[appscheme]://` và cấu hình sẵn universal link / app link (để placeholder domain).
- Deep link vào màn cần đăng nhập: lưu đích đến, đăng nhập xong thì chuyển tới đó.
- Màn 404, xử lý back trên Android.

## Phase 5 — Thông báo (push + local)

Viết trong `core/notifications`, chia tầng rõ:
- **Quyền**: xin quyền đúng thời điểm (có màn giải thích trước khi hiện popup hệ thống), xử lý trường hợp bị từ chối (dẫn vào Settings).
- **Token**: lấy device push token (FCM/APNs) và Expo push token, đăng ký và hủy đăng ký với backend qua repository, cập nhật khi token đổi, xoá khi logout.
- **Android**: tạo notification channels (default, high priority, …), icon và màu thông báo.
- **iOS**: category và action button (ví dụ "Xem", "Đánh dấu đã đọc").
- **Xử lý nhận**: foreground (hiện in-app toast hoặc banner tuỳ loại), background, và **cold start** (`getLastNotificationResponseAsync`), không xử lý trùng.
- **Điều hướng khi bấm**: payload có `type` + `data`, ánh xạ sang route qua bảng mapping có validate bằng zod; payload sai thì về màn mặc định.
- Badge count, local notification / lịch nhắc, invalidate query liên quan khi nhận push.
- Feature `notifications` (nếu thiết kế có): danh sách, đã đọc/chưa đọc, cài đặt thông báo.
- Viết `docs/NOTIFICATIONS.md`: cách cấu hình FCM (`google-services.json`), APNs key trên EAS, cấu trúc payload mẫu, cách test bằng Expo push tool và curl.

## Phase 6 — Code toàn bộ màn hình

- Làm lần lượt **từng feature** theo DESIGN_ANALYSIS.md, mỗi feature đủ 3 tầng domain / data / presentation.
- Mỗi màn: đúng pixel thiết kế, đủ state loading (skeleton), empty, error (có retry), pull-to-refresh, pagination nếu là list, xử lý bàn phím, safe area, dark mode.
- Form: validate bằng zod, thông báo lỗi i18n, disable khi đang gửi.
- Optimistic update ở những chỗ hợp lý.
- Xong mỗi feature thì commit, đánh dấu tiến độ trong `docs/DESIGN_ANALYSIS.md`.

## Phase 7 — Test & CI

- Unit test cho mọi use case, mapper, repository (mock datasource), store, util.
- Component test cho design system và các màn chính (RNTL + MSW).
- Maestro flow cho: đăng nhập, luồng chính, mở app từ deep link.
- GitHub Actions: PR chạy typecheck + lint + test có cache; workflow EAS build/update chạy thủ công theo môi trường.

## Phase 8 — Tài liệu và đóng gói thành template

- `README.md`: yêu cầu môi trường, cách chạy, biến môi trường, build, release, OTA.
- `docs/ARCHITECTURE.md`: sơ đồ tầng, quy tắc phụ thuộc, luồng dữ liệu (mermaid).
- `docs/ADD_FEATURE.md`: hướng dẫn thêm feature mới từng bước, kèm generator `npm run gen:feature <name>` (dùng plop hoặc script node) để sinh khung domain/data/presentation, test và route.
- `docs/NEW_PROJECT.md` + script `npm run rename -- --name "X" --bundle com.x.app --scheme x`: đổi tên app, bundle id, scheme, màu brand để tái dùng template.
- `docs/DECISIONS.md`: các quyết định kỹ thuật và lý do.
- `CLAUDE.md` ở gốc: tóm tắt kiến trúc, quy ước đặt tên, lệnh hay dùng, các luật bắt buộc (không import sai tầng, không hardcode màu…), để các phiên Claude Code sau làm đúng chuẩn.

## Định nghĩa "hoàn thành"

- [ ] Tất cả màn hình trong thiết kế đã được code và điều hướng được, khớp thiết kế ở cả light/dark.
- [ ] App chạy đầy đủ với mock API trên iOS và Android (dev client).
- [ ] `typecheck`, `lint` (gồm boundaries), `test` đều pass, không có warning ở console khi chạy.
- [ ] Push notification: nhận được ở foreground/background/killed, bấm vào mở đúng màn.
- [ ] Deep link mở đúng màn, kể cả màn cần đăng nhập.
- [ ] Build được 3 profile EAS (ít nhất kiểm tra cấu hình hợp lệ bằng `eas build --profile ... --local` hoặc `expo prebuild` không lỗi).
- [ ] Đủ tài liệu ở Phase 8, generator và script rename chạy được.

Cuối cùng, gửi tôi bản tóm tắt: những gì đã làm, giả định đã đưa ra, việc tôi cần tự làm (key Firebase/APNs, Sentry DSN, domain universal link, tài khoản EAS…).
