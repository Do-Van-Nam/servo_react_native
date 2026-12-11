# Quyết định kỹ thuật

Mỗi mục: **Quyết định** · Lý do · Hệ quả / cách đảo ngược. Mục mới thêm ở cuối.

## D1. Expo SDK 58, New Architecture, CNG

- Expo SDK 58 (RN 0.88, React 19.3) — bản stable mới nhất lúc khởi tạo (12/2026). Dự án không commit `ios/` `android/`; mọi cấu hình native nằm trong `app.config.ts` + config plugin (`npm run prebuild:clean` để sinh lại).
- Bật `experiments.reactCompiler` (mặc định của template SDK 58) → không cần `useMemo`/`useCallback` thủ công trong đa số trường hợp.

## D2. Cấu hình theo môi trường

- `APP_ENV` (development / staging / production) quyết định tên app, bundle id (`.dev`, `.staging`), scheme (`servo-dev`, `servo-stg`, `servo`) và icon (dải màu cam / hồng ở góc). Cài song song được 3 bản trên một máy.
- Biến runtime dùng tiền tố `EXPO_PUBLIC_` và được validate bằng zod ở `src/core/config/env.ts`; app dừng ngay khi khởi động nếu sai cấu hình (fail fast).
- `google-services.json` chỉ được gắn khi file tồn tại → `expo prebuild` vẫn chạy khi chưa có Firebase.

## D3. MSW 2.x thay vì 3.x

- MSW 3 đã bỏ entry `msw/native`. Dùng **MSW 2.15** (`msw/native` trên app, `msw/node` trong Jest) kèm polyfill `fast-text-encoding` + `react-native-url-polyfill`.
- Mock server được bật trong `src/bootstrap` khi `EXPO_PUBLIC_USE_MOCK_API=true`. Code mock vẫn nằm trong bundle production (Metro không tree-shake `require` có điều kiện) — chấp nhận được vì dữ liệu mock không nhạy cảm; khi có backend thật có thể chuyển sang alias Metro để loại hẳn.

## D4. Ranh giới tầng bằng eslint-plugin-boundaries v7

- Element = thư mục (`partialMatch: false`): `app`, `core`, `core-pure` (`core/utils`, `core/types`), `design-system`, `shared`, `feature-domain|data|presentation`, `feature` (gốc feature: `index.ts`, `di.ts`), `mocks`, `bootstrap`, `test-support`.
- Import feature khác chỉ qua `src/features/<x>/index.ts`. Domain còn bị chặn import React/RN/Expo/axios bằng `no-restricted-imports`.
- `boundaries/no-unknown-files` bật: file mới phải thuộc một element (tránh code "trôi nổi").
- ESLint giữ ở v9 vì `eslint-config-expo` 58 chưa hỗ trợ ESLint 10.

## D5. Không nhúng font tuỳ biến

- Thiết kế dùng font hệ thống (SF Pro / Roboto). `expo-font` vẫn được cài để dự án dùng template có thể thêm font (xem `docs/NEW_PROJECT.md`).

## D6. Test: RNTL 14 + test-renderer 1.3

- RNTL 14 dùng API async (`await render`, `await fireEvent`), cần `test-renderer@1.3` cho React 19.3.

## D7. Styling: react-native-unistyles v3

- Unistyles 3.9 tương thích SDK 58 (RN 0.88, New Architecture, Nitro Modules) → dùng đúng như tech stack, không cần ThemeProvider tự viết.
- Tích hợp qua `withUnistylesConfig` trong `metro.config.js` (Babel plugin `react-native-unistyles/plugin` đã deprecated từ 3.9). Jest dùng `react-native-unistyles/mocks`, không cần plugin.
- Token tách 2 tầng: `design-system/tokens` (primitive: palette, typography, spacing, radius, shadow, motion, size, zIndex) và `design-system/theme` (semantic colors cho dark / light). Component chỉ dùng `theme.colors.*` (semantic) và các token — không hex, không số "ma".
- Theme dark là mặc định (thiết kế chỉ có dark); light suy ra theo cùng hệ màu. Người dùng chọn Hệ thống / Tối / Sáng, lưu MMKV, áp dụng qua `UnistylesRuntime` (không re-render toàn cây).
- `StyleSheet` của `react-native` bị chặn bằng lint (`no-restricted-imports`) để mọi style đi qua Unistyles.

## D8. Reanimated trong Jest

- Runtime JS của Reanimated 4 trong Jest kéo theo nhánh web (cần DOM). Dùng mock gọn `jest/mocks/reanimated.js` (animation kết thúc ngay, layout animation no-op) — test kiểm tra hành vi, không kiểm tra animation.
- `react-native-web` được cài lại (peer của expo-router / reanimated web utils), cho phép chạy `expo start --web` khi cần.

## D9. Overlay toàn cục

- Toast / Dialog / Sheet dùng một Zustand store trong design-system và API mệnh lệnh `toast.show()`, `await dialog.confirm()`, `sheet.open()` gọi được từ bất kỳ đâu (kể cả notification handler). Host (`ToastHost`, `DialogHost`, `SheetHost`) mount một lần ở root layout.

## D10. Network & phiên đăng nhập

- `HttpClient` là interface trong `core/network`; triển khai bằng Axios (`createAxiosHttpClient`). Mọi request bắt buộc có `schema` zod — response sai hợp đồng thành `AppError { code: 'INVALID_RESPONSE' }`, không bao giờ throw: trả `Result<T, AppError>`.
- 401 → một promise refresh dùng chung (hàng đợi), replay request đúng một lần; refresh thất bại → `session.signOut('expired')` gọi một lần. Retry backoff chỉ cho lỗi retryable với method idempotent (GET/PUT/DELETE).
- Token nằm trong SecureStore (`AFTER_FIRST_UNLOCK`), có cache bộ nhớ. Sign-out xoá token + các key MMKV gắn với user (`USER_SCOPED_KEYS`) và gọi listener `onSignOut` (feature tự đăng ký: xoá giỏ, huỷ push token, xoá query cache) — core không biết về feature.

## D11. Dependency injection

- `createInfrastructure()` dựng hạ tầng một lần (env, logger, storage, session, http, queryClient, analytics, errorReporter). `createContainer(infra)` gọi factory `features/*/di.ts` để tạo repository + use case. React lấy qua `useUseCases()` / `useInfra()`.
- `core/di/index.ts` chỉ export phần React (context, type) để presentation không kéo theo mọi feature module (tránh require cycle). Root layout và `src/test` import `container.ts` / `infrastructure.ts` trực tiếp.
- Test dựng container thật với storage bộ nhớ + MSW (`msw/node`, cùng handler như mock trong app) — không mock repository bằng tay.

## D12. "Realtime" bằng polling + push

- Prototype không có giao thức realtime và chưa có backend thật → danh sách sống (phiếu bếp, trạng thái order, bàn) dùng `refetchInterval` 10s **chỉ khi màn hình đang focus** (`useLiveRefetchInterval`), cộng với refetch khi app quay lại foreground / có mạng lại, và invalidate query tương ứng khi nhận push.
- Khi backend có WebSocket/SSE: thêm một adapter trong `core/realtime` gọi `queryClient.invalidateQueries` / `setQueryData` — màn hình không phải sửa.

## D13. Mock API trong bundle dev

- `EXPO_PUBLIC_USE_MOCK_API=true` (profile development) bật MSW (`msw/native`) qua `require` lười trong `src/bootstrap` → bản production (`false`) không thực thi mock. Mock DB seed từ dữ liệu prototype; PIN demo: 1234 (phục vụ), 2345 (bếp), 3456 (quản lý).
- Jest transform thêm `standard-navigation`, `@sentry/*` và file `.mjs` của MSW (đều phát hành ESM).

## D14. Điều hướng, guard và deep link

- Cây route: `/` (index quyết định nơi đến) · `(auth)` (login, pin) · `(main)` gồm segment thật `waiter/`, `chef/`, `manager/` (mỗi cái là Tabs từ `expo-router/js-tabs`) + modal `account` (formSheet), `notifications/*`. Form quản lý là route `…/form?id=` với `presentation: 'formSheet'` để deep link được.
- Guard bằng `Stack.Protected` hai tầng: root (đã / chưa đăng nhập) và `(main)` (đúng role). Bị chặn → `redirectTo="/"` → `index` đưa về màn chính của role. Không tự viết redirect trong từng màn.
- Deep link đi qua `src/app/+native-intent.tsx` → `normalizeIncomingPath` (scheme theo môi trường + universal link, bỏ qua host lạ) → `resolveIncomingPath`: chưa có phiên → lưu `pendingRedirect` (MMKV, xoá khi đăng xuất); sai role → màn chính + toast "Không có quyền". Sau đăng nhập `index` đọc `pendingRedirect` (`resolvePostSignIn`).
- Điều hướng ngoài component (notification handler…) dùng `navigation.open` / `navigation.navigate` trong `core/navigation`: lệnh gọi trước khi navigator mount được xếp hàng và chạy khi sẵn sàng.
- Tab bar tuỳ biến `RoleTabBar` (shared): TabBar dưới cho điện thoại, Sidebar 216px (`tabBarPosition: 'left'`) cho tablet ≥ 768dp. Nhãn từ `options.title`, badge từ `tabBarBadge`.
- Nút back Android giữ mặc định: trong tab có stack lồng (bill → receipt, form) thì pop; ở tab khác tab đầu → về tab đầu (`backBehavior: 'firstRoute'`); ở tab đầu → thoát app.
- Màn của các feature tạm là `PlaceholderScreen` cho tới Phase 6 (thay dần theo từng feature, xoá component khi xong).
- Test điều hướng dùng `renderRouter` trên cây `src/app` thật; stub `expo-router/build/testing-library/mocks` vì mock Reanimated chính thức không chạy (D8).

## D15. Composition root tách khỏi core

- `createContainer` phải import `features/*/di.ts`, điều mà `core` không được phép → chuyển container, `DIProvider` / `useUseCases` / `useInfra` và `AppProviders` sang `src/composition`. Luật boundaries: composition → core, shared, design-system và **chỉ** file `di.ts` của feature; presentation / app / test được import composition.
- `core/di` chỉ còn `createInfrastructure` (hạ tầng dùng chung, không biết feature nào).

## D16. Thông báo

- `expo-notifications` nằm sau interface `NotificationPlatform`; logic (phân loại foreground, dedupe tap, route theo role, invalidate cache, đăng ký token, primer, nhắc local) ở `NotificationService` và được test bằng `FakeNotificationPlatform`. Chi tiết: `docs/NOTIFICATIONS.md`.
- Đăng ký device token là hạ tầng (giống refresh token) → `core/notifications/device-registrar.ts` gọi thẳng `POST/DELETE /devices`; feature `notifications` chỉ giữ tuỳ chọn theo loại + 2 màn.
- Có EAS project id → Expo push token; không có → device token gốc (`provider: fcm | apns`) để backend tự gửi qua FCM / APNs.
- Màn giải thích quyền hiện **một lần** sau lần đăng nhập đầu tiên khi quyền còn `undetermined` (cờ MMKV `notifications.primerShown`, không xoá khi đăng xuất).
- Chưa dùng background task cho data-only push (mọi push có title/body); cách bật được ghi trong `docs/NOTIFICATIONS.md`.
- Query key gốc dùng chung ở `core/query/keys.ts` (`QUERY_ROOTS`) để push invalidate đúng cache của feature.

## D17. Đăng nhập bằng PIN

- `POST /auth/pin-login {role, pin}`; repository của feature `auth` gọi `session.signIn` khi thành công → session store đổi sang `signedIn` và guard `Stack.Protected` tự rời màn đăng nhập (không `router.replace` tay).
- HTTP 429 → `AppError.kind = 'rateLimited'`, kèm `retryAfterSeconds` lấy từ body hoặc header `Retry-After`. Màn PIN khoá bàn phím và đếm ngược; thiếu gợi ý thì khoá 30 giây (`DEFAULT_LOCK_SECONDS`).
- Độ dài PIN là quy tắc domain (`PIN_LENGTH` trong `features/auth/domain`); độ trễ gửi 160 ms (thiết kế) vẫn ở `CONSTANTS.PIN_SUBMIT_DELAY_MS`.
- Nền đăng nhập dùng `backgroundImage: radial-gradient(...)` có sẵn trong RN 0.88, không thêm thư viện gradient.
- Đăng xuất: gọi `POST /auth/logout` trước (khi token còn hiệu lực, lỗi mạng không chặn), rồi `session.signOut`.

## D18. Mẫu dùng chung cho màn quản trị

- Xoá có Hoàn tác 10 giây (G7): `useUndoableDelete` (`src/shared/hooks`) ẩn item ngay ở UI (danh sách lọc bỏ `pendingIds`), chỉ gọi `DELETE` khi hết thời gian. Không động vào cache của TanStack Query, nên dùng được cho cả query thường và infinite query. Rời màn khi còn item chờ xoá thì xoá luôn chứ không bỏ.
- Form M5: route `presentation: 'formSheet'` + `FormSheet` (`src/shared/components`) + react-hook-form + zod. Lỗi `fieldErrors` từ backend hiện dưới đúng field.

## D19. CI, typed routes, generator

- Typed routes chỉ được Expo sinh khi chạy `expo start` → `scripts/gen-route-types.mjs` (`npm run typegen`) chạy server ở cổng 8099, đợi có `.expo/types/router.d.ts` rồi dừng cả cây tiến trình. CI chạy lệnh này trước `tsc`.
- GitHub Actions: `ci.yml` (PR + `main`: typegen → typecheck → lint → test có coverage) và `eas.yml` (chạy tay: build theo profile hoặc OTA theo channel, cần secret `EXPO_TOKEN`).
- `npm run gen:feature` là script Node thuần (không dùng plop) để không thêm dependency. Script sinh feature chạy được ngay kèm test và tự nối vào container, `QUERY_ROOTS`, i18n. `npm run rename` sửa text ở `app.config.ts`, package, locale, ví dụ deep link và `eas.json` / `.env*`.
- Jest mock `@sentry/react-native`: SDK thật tạo `setInterval` ngay khi import nên worker Jest không thoát được.

## D20. Các feature quản trị và tổng quan (đợt 1, Phase 6)

- **Phát triển song song**: mỗi feature làm trong một git worktree riêng (`node_modules` là junction tới repo chính), rồi merge `--no-ff` vào `main`. Xung đột chỉ xảy ra ở `composition/container.ts` (mỗi feature thêm một dòng).
- **Màu trạng thái bàn** dùng token có sẵn: trống = `status.success`, đang phục vụ = `status.warning`, chờ thanh toán = `status.attention`; sơ đồ bàn và dashboard dùng chung.
- **Yêu cầu tính tiền (G4)**: nhấn giữ bàn đang phục vụ (hoặc dùng action của trình đọc màn hình) → xác nhận → `POST /tables/:id/request-bill` → cập nhật bàn đó trong cache. Chế độ Sơ đồ / Danh sách lưu ở `STORAGE_KEYS.tableView` và giữ lại sau khi đăng xuất (là tuỳ chọn thiết bị).
- **Sơ đồ bàn không polling**: làm mới bằng kéo xuống và khi push invalidate `QUERY_ROOTS.tables`. Polling chỉ dùng cho đơn / bếp (D12).
- **Bật / tắt còn hàng** là optimistic, lỗi thì trả lại trạng thái cũ và hiện toast. Danh sách món và nhân sự là infinite query, 20 mục mỗi trang (FlashList, đã nạp `@shopify/flash-list/jestSetup`).
- **Lỗi form**: `fieldErrors` hoặc 409 từ backend hiện dưới đúng field (theo `code` của backend: `EMAIL_TAKEN` → `staff.duplicateEmail`, `STAFF_PIN_TAKEN` → `staff.duplicatePin`, `TABLE_NAME_TAKEN` → `validation.duplicateTable`, xem D24); lỗi khác hiện toast. Giá tiền nhận cả dạng "65.000đ" (`parseMoneyInput`).
- **Đăng xuất**: `useSignOut()` (`@/features/auth`) chỉ gọi use case và chặn bấm lặp. Xoá cache query, gỡ push token và xoá dữ liệu theo user là việc của các listener `session.onSignOut` đăng ký trong `createInfrastructure`.
- **Sheet tài khoản**: khi mở màn khác (Cài đặt thông báo, Design system) thì `router.back()` đóng sheet trước, rồi mới `navigation.navigate`, để màn mới không bị đẩy chồng lên sheet.
- **Dashboard**: biểu đồ luôn đủ các giờ 11h–18h (giờ không có doanh thu = 0), top 4 món; lỗi summary hiện toàn màn (có thử lại), lỗi biểu đồ chỉ hiện trong panel, lỗi top món thì ẩn phần đó.

## D21. Thanh toán (W4, W5)

- **Tổng tiền tính ở máy**: subtotal, VAT và tổng tính từ các dòng hoá đơn và `vatRate` do backend trả (VAT làm tròn tới đồng), khớp với mock. Khi backend thật có giảm giá hay phí phục vụ thì dùng tổng của backend.
- **Cache hoá đơn** nằm dưới `QUERY_ROOTS.tables` (`[tables, 'bill', tableId]`), nên mọi sự kiện về bàn hay đơn đều làm mới hoá đơn đang mở mà không cần nối thêm. Biên nhận: `[payments, 'receipt', id]`.
- **Bàn được chọn khi mở W4**: bàn trong `?tableId=` nếu còn cần thanh toán; nếu không thì bàn đầu tiên đang chờ thanh toán; nếu không nữa thì bàn đầu tiên đang phục vụ. Mở W4 cho bàn đang phục vụ thì gửi `request-bill` một lần cho mỗi bàn (G4, lỗi không chặn màn).
- **Nút xác nhận** bị khoá, kèm nhãn "Chọn phương thức thanh toán", cho tới khi chọn phương thức; cũng khoá khi hoá đơn rỗng hoặc đang gửi. Cách này thay cho toast báo "chưa chọn phương thức" trong prototype.
- **Sau khi thanh toán**: làm mới tables, orders, kitchen, payments, dashboard; đặt sẵn biên nhận vào cache rồi chuyển sang W5. In hoá đơn và gửi Zalo / email gọi endpoint rồi hiện toast (G13).

## D22. Gọi món, trạng thái đơn, bếp (W2, W2a, W3, C1, C2)

- **Một query cho mọi màn đơn**: W3, C1, C2 và các badge trên tab cùng đọc `[orders, 'active']`; cấu hình bếp nằm ở `[kitchen, 'settings']`. Mọi màn luôn thấy cùng một dữ liệu và chỉ tốn một request polling.
- **Polling**: màn hình dùng `useLiveRefetchInterval`, chỉ chạy khi màn đang focus. Badge trên tab luôn poll mỗi `CONSTANTS.LIVE_REFETCH_MS` vì layout tab không bao giờ mất focus; TanStack Query vẫn dừng khi app ở nền hoặc offline.
- **Optimistic**: nhận đơn, hoàn thành, đã mang ra bàn đổi danh sách ngay (đơn đã mang ra biến mất); lỗi thì trả lại như cũ kèm toast. Lượt làm mới sau mỗi thay đổi bị bỏ qua khi còn thay đổi khác đang chạy, để không ghi đè lên nhau.
- **Giỏ order**: mỗi bàn một giỏ, lưu MMKV ở `orders.cart` kèm `lastTableId` (G5). Đăng xuất thì xoá cả bản trong bộ nhớ (listener `session.onSignOut` đăng ký trong `di.ts` của feature). Ghi chú lưu dạng mã `NoteCode` và dịch ở client (G15).
- **Trễ**: badge "TRỄ" chỉ hiện cho đơn chờ hoặc đang nấu đã chờ ≥ ngưỡng (`GET /settings/kitchen`, mặc định 15 phút). Đơn đã xong mà quá ngưỡng chỉ tô đỏ thời gian. Thời gian chờ tính lại mỗi 60 giây (G10).
- **Highlight từ push / deep link** (`?highlight=`): thẻ đơn có viền `brand.light`; trên phone, C1 tự chuyển sang cột chứa đơn đó.

## D23. Kiểm tra native và các giới hạn đã biết

- **`expo prebuild`** đã kiểm tra trên Windows: Android sinh đúng (`com.anhbeo.servo`, scheme `servo` + `https` với `autoVerify`, `POST_NOTIFICATIONS`, icon thông báo, plugin Sentry). `expo config --type prebuild` cho cả 3 môi trường ra đúng tên app, bundle id, scheme và OTA.
- **iOS** không prebuild được trên Windows (Expo bỏ qua): kiểm tra trên macOS / Linux, hoặc bằng `eas build`.
- **Không chạy prebuild trong git worktree có `node_modules` là junction / symlink**: bước đổi tên package Android của `@expo/config-plugins` ghép pattern glob bằng `path.join` (có `\` trên Windows), nên quét cả cây thư mục và đi theo junction, chạy mãi không xong. Chạy trong checkout thường thì mất khoảng 1,5 phút.
- **Jest** đôi khi in cảnh báo "A worker process has failed to exit gracefully" khi chạy nhiều worker. Chạy từng suite riêng với `--detectOpenHandles` (cả 40 suite) không thấy handle nào. Cảnh báo chỉ do worker bị dừng cưỡng bức lúc teardown khi máy đang tải nặng, không làm test sai.

## D24. Khớp contract với backend thật (servo-web `apps/api`)

- **Nguồn contract**: `servo-web/packages/contracts`. Mock MSW (`src/mocks`) trả đúng shape và enum của API thật, nên dev offline và Jest vẫn chạy mà không cần backend.
- **Enum**: API dùng UPPER_CASE (`WAITER`, `FULL_TIME`, `BANK_QR`…), app giữ chữ thường. Chỉ có tầng data chuyển đổi (`core/types/api-enums.ts` và các `*-dto.ts`). `ADMIN` đăng nhập như `manager`; tài khoản không có ca hiện là "toàn thời gian".
- **Lỗi**: backend trả RFC 9457 Problem Details. `error-mapper` lấy `detail ?? title` làm message và `errors[]` làm `fieldErrors`. 429 đọc header `Retry-After`. Các form xử lý lỗi theo `code`: `EMAIL_TAKEN`, `STAFF_PIN_TAKEN`, `TABLE_NAME_TAKEN`, `DISH_UNAVAILABLE`, `ORDER_INVALID_TRANSITION`, `TABLE_HAS_OPEN_ORDERS`.
- **Phân trang**: món và đơn dùng cursor `{items, nextCursor}`. Thống kê món (tổng / hết hàng) đi hết các trang với `limit=100`. `GET /staff` trả hết một lần (không phân trang), và không có `GET /staff/:id`, nên `get(id)` lấy từ danh sách.
- **Query mảng**: axios dùng `paramsSerializer { indexes: null }` để gửi `status=PENDING&status=COOKING` (Express đọc thành mảng).
- **Nhân viên có email** (bắt buộc ở backend): thêm field vào form, lưu chữ thường.
- **Ghi chú món**: app giữ mã camelCase (`notSpicy`), API dùng snake (`not_spicy`) giống web; chuyển đổi trong `order-dto.ts`.
- **Đơn đã huỷ** (`CANCELLED`) bị lọc khỏi danh sách đơn đang chạy.
- **Dashboard**: summary ghép từ `/dashboard/summary` và `/dashboard/tables`, còn số đơn chờ mang ra lấy từ `/orders?status=READY`. Không dùng live-orders vì endpoint này chỉ trả tối đa 8 đơn. `revenueDeltaPct` là null khi hôm qua không có doanh thu, lúc đó không hiện % thay đổi.
- **Tuỳ chọn thông báo**: API lưu ma trận loại × kênh (`IN_APP` / `EMAIL` / `PUSH`) và `PUT` ghi đè cả ma trận. Công tắc trong app là kênh `PUSH`; khi lưu, app `GET` ma trận rồi chỉ đổi cột `PUSH` để giữ nguyên các kênh chỉnh trên web. Loại theo vai trò: phục vụ = món xong, gọi nhân viên, yêu cầu tính tiền; bếp = đơn mới, đơn trễ; quản lý = đơn mới, đơn trễ, yêu cầu tính tiền, đặt bàn mới.
- **Backend còn thiếu**:
  - Không có endpoint in hoá đơn, nên đã bỏ nút In ở W5. Nếu cần có thể in trên máy bằng `expo-print`.
  - Gửi hoá đơn chỉ hỗ trợ email (`POST /payments/:id/send {email}`), nên W5 cho nhập email.
  - Không có đăng ký push token native (`/devices`); backend chỉ có web-push. Mock vẫn giữ `/devices` để luồng push trong app chạy được, còn khi chạy với backend thật thì đăng ký token sẽ lỗi (không chặn app).
