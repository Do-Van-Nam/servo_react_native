# Servo: app gọi món cho nhà hàng

App React Native (Expo) cho ba vai trò: **phục vụ** (sơ đồ bàn, gọi món, trạng thái đơn, thanh toán), **bếp** (hàng đợi món) và **quản lý** (doanh thu, nhân sự, menu, bàn). Đăng nhập bằng vai trò + PIN 4 số, có tiếng Việt và tiếng Anh, giao diện tối / sáng.

Dự án cũng là **template**: kiến trúc, thông báo, điều hướng, design system, network, i18n, cấu hình môi trường và CI đều dùng lại được. Xem `docs/NEW_PROJECT.md`.

| Tài liệu                                             | Nội dung                                                |
| ---------------------------------------------------- | ------------------------------------------------------- |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)       | Các tầng, quy tắc phụ thuộc, luồng dữ liệu              |
| [`docs/ADD_FEATURE.md`](docs/ADD_FEATURE.md)         | Thêm feature mới, generator `gen:feature`               |
| [`docs/NEW_PROJECT.md`](docs/NEW_PROJECT.md)         | Dùng template cho app khác, script `rename`             |
| [`docs/NOTIFICATIONS.md`](docs/NOTIFICATIONS.md)     | Push / local notification, payload, cấu hình FCM / APNs |
| [`docs/DECISIONS.md`](docs/DECISIONS.md)             | Quyết định kỹ thuật và lý do                            |
| [`docs/DESIGN_ANALYSIS.md`](docs/DESIGN_ANALYSIS.md) | Phân tích thiết kế, danh sách màn, giả định, tiến độ    |

## Yêu cầu

- Node theo `.nvmrc` (`nvm use`), npm.
- Một trong hai nền tảng: Xcode 26 + iOS Simulator, hoặc Android Studio + emulator có Google Play (push không chạy trên emulator không có Play).
- Tài khoản Expo để build bằng EAS (`npx eas-cli@latest login`).

App dùng **development build** (có native module riêng: MMKV, Unistyles, Sentry…), không chạy được trong Expo Go.

## Chạy lần đầu

```bash
npm ci
cp .env.example .env            # mặc định dùng mock API, không cần backend
npx expo run:ios                # hoặc: npx expo run:android (build dev client lần đầu)
npm start                       # các lần sau: chỉ Metro
```

Tài khoản demo (mock API), chọn vai trò rồi nhập PIN:

| Vai trò | PIN    |
| ------- | ------ |
| Phục vụ | `1234` |
| Bếp     | `2345` |
| Quản lý | `3456` |

Sai PIN 5 lần thì vai trò đó bị khoá 30 giây. Dữ liệu mock nằm trong bộ nhớ và mất khi tải lại app.

## Biến môi trường

Biến build-time được `app.config.ts` đọc. Biến `EXPO_PUBLIC_*` được đóng vào bundle JS (không chứa bí mật) và kiểm tra bằng zod lúc khởi động (`src/core/config/env.ts`): sai thì app dừng ngay.

| Biến                                                | Ý nghĩa                                                                    |
| --------------------------------------------------- | -------------------------------------------------------------------------- |
| `APP_ENV`, `EXPO_PUBLIC_APP_ENV`                    | `development` / `staging` / `production`: tên app, bundle id, scheme, icon |
| `EXPO_PUBLIC_API_URL`                               | Base URL backend                                                           |
| `EXPO_PUBLIC_API_TIMEOUT_MS`                        | Timeout request                                                            |
| `EXPO_PUBLIC_USE_MOCK_API`                          | `true`: chạy MSW mock ngay trong app (`src/mocks`)                         |
| `EXPO_PUBLIC_SENTRY_DSN`                            | Để trống thì tắt Sentry                                                    |
| `EXPO_PUBLIC_UNIVERSAL_LINK_DOMAIN`                 | Domain https được coi là deep link của app                                 |
| `EAS_PROJECT_ID`, `EAS_OWNER`                       | Từ `eas init`; cần cho EAS Update và Expo push token                       |
| `SENTRY_ORG`, `SENTRY_PROJECT`, `SENTRY_AUTH_TOKEN` | Upload source map khi build (token là secret)                              |
| `GOOGLE_SERVICES_JSON`                              | Đường dẫn `google-services.json` (EAS file env)                            |

Ba môi trường cài song song được trên một máy:

| `APP_ENV`   | Tên app       | Bundle id                  | Scheme      |
| ----------- | ------------- | -------------------------- | ----------- |
| development | Servo Dev     | `com.anhbeo.servo.dev`     | `servo-dev` |
| staging     | Servo Staging | `com.anhbeo.servo.staging` | `servo-stg` |
| production  | Servo         | `com.anhbeo.servo`         | `servo`     |

## Lệnh hay dùng

| Lệnh                                    | Việc                                                          |
| --------------------------------------- | ------------------------------------------------------------- |
| `npm start` / `npm run start:mock`      | Metro cho dev client (bản `:mock` ép bật mock API)            |
| `npm run typegen`                       | Sinh typed routes (`.expo/types`) sau khi thêm hoặc đổi route |
| `npm run typecheck`                     | `tsc --noEmit`                                                |
| `npm run lint` / `npm run lint:fix`     | ESLint, gồm ranh giới tầng (boundaries) và Prettier           |
| `npm test` / `npm run test:ci`          | Jest + React Native Testing Library + MSW                     |
| `npm run e2e`                           | Maestro (`.maestro/`), cần app dev đang chạy trên máy ảo      |
| `npm run gen:feature -- <name>`         | Sinh feature mới (`docs/ADD_FEATURE.md`)                      |
| `npm run rename -- --name … --bundle …` | Đổi thương hiệu template (`docs/NEW_PROJECT.md`)              |
| `npm run gen:icons`                     | Sinh lại icon / splash                                        |
| `npm run prebuild:clean`                | Sinh lại `ios/`, `android/` (không commit hai thư mục này)    |
| `npm run doctor`                        | `expo-doctor`                                                 |

Commit theo Conventional Commits. Husky chạy lint-staged và commitlint.

## Build và phát hành

Build bằng EAS, theo các profile trong `eas.json`:

```bash
npm run build:dev        # dev client (simulator / APK nội bộ), mock API bật
npm run build:staging    # bản test nội bộ, channel staging
npm run build:prod       # bản store, tự tăng build number, channel production
npx eas-cli@latest submit --profile production --platform ios|android
```

Trên GitHub, workflow **EAS build / update** (chạy tay) làm đúng các việc trên. Cần secret `EXPO_TOKEN`.

### Cập nhật OTA (EAS Update)

```bash
npm run update:staging   # channel staging
npm run update:prod      # channel production
```

- `runtimeVersion` dùng policy `fingerprint`: bản OTA chỉ đến được các build có cùng native code. Đổi native (thêm thư viện native, đổi config plugin) thì phải build lại.
- App kiểm tra cập nhật khi khởi động và khi quay lại foreground (`src/core/updates`). Bản cập nhật đánh dấu bắt buộc sẽ hiện màn "Cập nhật bắt buộc" và tự tải lại.

### CI

`.github/workflows/ci.yml` chạy trên mọi PR và trên `main`: `npm ci` → typegen → typecheck → lint → test (kèm coverage).

## Deep link

- Scheme: `servo://waiter/tables`, `servo-dev://chef/queue?highlight=o1044`…
- Universal link: `https://<EXPO_PUBLIC_UNIVERSAL_LINK_DOMAIN>/waiter/orders`. Cần host hai file trên domain đó:
  - `/.well-known/apple-app-site-association`, gồm `applinks.details[].appIDs: ["<TEAM_ID>.com.anhbeo.servo"]` và `components: [{ "/": "/*" }]`
  - `/.well-known/assetlinks.json`, gồm `package_name: "com.anhbeo.servo"` và SHA-256 của khoá ký (`eas credentials`)
- Mở một màn cần đăng nhập khi chưa đăng nhập: app nhớ đường dẫn, sau khi đăng nhập thì mở đúng màn đó nếu vai trò được phép, nếu không thì về màn chính và báo "Không có quyền truy cập".

Thử nhanh: `npx uri-scheme open "servo-dev://waiter/bill?tableId=t3" --ios`.

## Sự cố thường gặp

| Hiện tượng                                 | Cách xử lý                                                                                    |
| ------------------------------------------ | --------------------------------------------------------------------------------------------- |
| `tsc` báo lỗi kiểu ở `href` / route mới    | `npm run typegen` để sinh lại typed routes                                                    |
| `expo prebuild` treo trên Windows          | Chạy trong checkout thường, không chạy trong git worktree có `node_modules` là junction (D23) |
| Cần thư mục `ios/`                         | Prebuild iOS chỉ chạy trên macOS / Linux, hoặc dùng `npm run build:dev` (EAS)                 |
| Jest in "worker failed to exit gracefully" | Không ảnh hưởng kết quả; chạy `npx jest --maxWorkers=2` nếu máy yếu (D23)                     |
| Push không nhận được trên emulator         | Dùng máy thật hoặc emulator có Google Play; xem `docs/NOTIFICATIONS.md`                       |
