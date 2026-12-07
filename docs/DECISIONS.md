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
- Token tách 2 tầng: `design-system/tokens` (primitive: palette, typography, spacing, radius, shadow, motion, size, zIndex) và `design-system/theme` (semantic colors cho dark / light). Component chỉ dùng `theme.colors.*` (semantic) và các token — không hex, không số "ma".
- Theme dark là mặc định (thiết kế chỉ có dark); light suy ra theo cùng hệ màu. Người dùng chọn Hệ thống / Tối / Sáng, lưu MMKV, áp dụng qua `UnistylesRuntime` (không re-render toàn cây).
- `StyleSheet` của `react-native` bị chặn bằng lint (`no-restricted-imports`) để mọi style đi qua Unistyles.

## D8. Reanimated trong Jest

- Runtime JS của Reanimated 4 trong Jest kéo theo nhánh web (cần DOM). Dùng mock gọn `jest/mocks/reanimated.js` (animation kết thúc ngay, layout animation no-op) — test kiểm tra hành vi, không kiểm tra animation.
- `react-native-web` được cài lại (peer của expo-router / reanimated web utils), cho phép chạy `expo start --web` khi cần.

## D9. Overlay toàn cục

- Toast / Dialog / Sheet dùng một Zustand store trong design-system và API mệnh lệnh `toast.show()`, `await dialog.confirm()`, `sheet.open()` gọi được từ bất kỳ đâu (kể cả notification handler). Host (`ToastHost`, `DialogHost`, `SheetHost`) mount một lần ở root layout.
