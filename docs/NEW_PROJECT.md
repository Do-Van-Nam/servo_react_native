# Dùng template cho dự án mới

Tài liệu cho dev mobile khởi tạo một app mới từ template Servo. Làm lần lượt từ trên xuống.

## 1. Lấy mã nguồn

```bash
git clone <repo-template> acme-pos && cd acme-pos
rm -rf .git && git init
nvm use            # Node theo .nvmrc
npm ci
cp .env.example .env
```

## 2. Đổi tên, bundle id, scheme, màu

```bash
npm run rename -- --name "Acme POS" --bundle com.acme.pos --scheme acmepos --color "#0A84FF" \
  --domain app.acme.com
```

| Tham số    | Đổi ở đâu                                                                                                          |
| ---------- | ------------------------------------------------------------------------------------------------------------------ |
| `--name`   | `BRAND.name` (`app.config.ts`), `common.appName` ở mọi locale                                                      |
| `--bundle` | `BRAND.bundleId`; bản dev / staging tự thêm `.dev` / `.staging`. Cũng thay trong `docs/`                           |
| `--scheme` | `BRAND.scheme` (`acmepos`, `acmepos-dev`, `acmepos-stg`) và các ví dụ deep link trong `src/`, `docs/`, `.maestro/` |
| `--slug`   | slug Expo và tên package npm (mặc định suy ra từ `--name`)                                                         |
| `--color`  | `BRAND.primaryColor`: màu nhấn native (status bar Android, icon thông báo)                                         |
| `--domain` | domain universal link / App Links (`BRAND.associatedDomain`)                                                       |

Thêm `--dry-run` để xem trước. Script chỉ sửa text. `ios/` và `android/` được sinh lại (CNG), không sửa tay.

## 3. Thương hiệu trong giao diện

1. **Bảng màu**: sửa `src/design-system/tokens/palette.ts`. Theme sáng và tối (`theme/colors.dark.ts`, `theme/colors.light.ts`) chỉ tham chiếu palette, nên thường chỉ cần đổi dải `brand` (và `violet`, `gold` nếu đổi màu role).
2. **Icon / splash**: `npm run gen:icons -- --brand "#0A84FF"` sinh lại `assets/images/*`, gồm cả icon có dải màu cho bản dev và staging. Muốn dùng logo thật thì thay các file PNG cùng tên (icon 1024×1024, foreground Android 432×432 có vùng an toàn 66%, notification icon trắng trên nền trong suốt).
3. **Font**: template dùng font hệ thống. Font riêng: thêm file vào `assets/fonts`, khai báo plugin `expo-font` trong `app.config.ts`, rồi đặt `fontFamily` trong `src/design-system/tokens/typography.ts`.
4. **Ngôn ngữ**: `src/core/i18n/locales/vi.ts` là nguồn của kiểu key. Thêm ngôn ngữ = thêm file cùng shape với `en.ts`, rồi khai báo trong `src/core/i18n/i18n.ts` và `src/core/types/language.ts`.

## 4. Bỏ phần nghiệp vụ nhà hàng

Các feature trong `src/features/` (tables, menu, orders, billing, staff, dashboard) là ví dụ. Với mỗi feature không dùng:

1. Xoá thư mục `src/features/<x>`.
2. Xoá các route của nó trong `src/app/` và dòng đăng ký trong `src/composition/container.ts`.
3. Xoá namespace i18n tương ứng, endpoint mock (`src/mocks`) và builder trong `PATHS`.
4. Chạy `npm run typegen && npm run typecheck`: lỗi kiểu chỉ ra mọi chỗ còn tham chiếu.

Phần nền tảng giữ nguyên: `core/` (network, auth, query, i18n, storage, notifications, navigation, error, analytics, OTA), `design-system/`, `shared/`, `composition/`, `test/`. Thêm feature mới bằng `npm run gen:feature` (xem `docs/ADD_FEATURE.md`).

Role (`waiter | chef | manager`) nằm ở `src/core/types/role.ts` và được dùng cho guard điều hướng (`src/core/navigation/paths.ts`) cùng tab theo role (`src/app/(main)/`). Đổi danh sách role ở đó, typecheck sẽ chỉ ra các chỗ cần sửa.

## 5. Dịch vụ bên ngoài (cần tài khoản của bạn)

| Việc               | Cách làm                                                                                                                                              |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| EAS                | `npx eas-cli@latest init` → ghi `EAS_PROJECT_ID`, `EAS_OWNER` vào `.env` và EAS environment variables                                                 |
| Backend            | `EXPO_PUBLIC_API_URL` trong từng profile của `eas.json`; tắt mock bằng `EXPO_PUBLIC_USE_MOCK_API=false`                                               |
| Push Android (FCM) | Firebase → app Android cho từng bundle id → `google-services.json` (file env `GOOGLE_SERVICES_JSON` trên EAS) + FCM V1 key qua `eas credentials`      |
| Push iOS (APNs)    | `eas credentials` → iOS → Push Notifications → APNs key (.p8)                                                                                         |
| Sentry             | `EXPO_PUBLIC_SENTRY_DSN`; `SENTRY_ORG`, `SENTRY_PROJECT`, `SENTRY_AUTH_TOKEN` (secret) để upload source map                                           |
| Universal link     | Host `/.well-known/apple-app-site-association` và `/.well-known/assetlinks.json` trên domain ở `--domain` (mẫu: `docs/NOTIFICATIONS.md`, `README.md`) |
| CI                 | Secret `EXPO_TOKEN` trên GitHub cho workflow `EAS build / update`                                                                                     |

Chi tiết push: `docs/NOTIFICATIONS.md`.

## 6. Kiểm tra cuối

```bash
npx expo prebuild --clean     # sinh native, bắt lỗi config plugin
npm run typegen && npm run typecheck && npm run lint && npm test
npm run build:dev             # dev client trên EAS
```
