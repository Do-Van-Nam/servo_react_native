# CLAUDE.md

Hướng dẫn cho các phiên Claude Code làm việc trong repo này. Đọc kèm `AGENTS.md` (quy tắc Expo chung).

## Dự án

Servo: app gọi món cho nhà hàng, Expo SDK 58 (RN 0.88, React 19.3, New Architecture, CNG), TypeScript strict. Ba vai trò waiter / chef / manager, i18n vi (mặc định) + en, theme tối (mặc định) + sáng. Backend chưa có → MSW mock trong app (`src/mocks`). Dự án đồng thời là template.

Tài liệu: `docs/ARCHITECTURE.md` (tầng, luồng), `docs/ADD_FEATURE.md`, `docs/DECISIONS.md` (D1–D…), `docs/DESIGN_ANALYSIS.md` (màn, giả định, tiến độ), `docs/NOTIFICATIONS.md`. Thiết kế gốc: `design/Servo.dc.html`.

## Lệnh

```bash
npm run typegen      # sinh .expo/types (typed routes) — sau khi thêm/đổi route, trước typecheck
npm run typecheck    # tsc --noEmit
npm run lint         # eslint (boundaries + prettier), --max-warnings=0
npm test             # jest; một file: npx jest src/features/auth
npm run gen:feature -- <kebab-name> [--entity X] [--route "(main)/…"]
npx expo install <pkg>   # luôn dùng thay cho npm install <pkg>; không tự đoán version
```

Xong một việc: typecheck + lint + test đều phải sạch. Jest chạy lâu (~1–2 phút) → chạy nền.

## Kiến trúc (bắt buộc)

- Feature: `src/features/<x>/{domain,data,presentation}` + `di.ts` (`createXModule(infra)`) + `index.ts` (public API). Đăng ký module trong `src/composition/container.ts`.
- **domain**: TS thuần, chỉ import `@/core/types`, `@/core/utils`. Trả `Result<T, AppError>`, không throw.
- **data**: zod DTO + mapper → entity; API qua `HttpClient` (`infra.http`), không import axios trực tiếp.
- **presentation**: use case qua `useUseCases()` (`@/composition`); query `useQuery({ queryKey, queryFn: () => unwrap(...) })`; key bắt đầu bằng `QUERY_ROOTS.<x>`. Không import `data/`.
- Feature khác / route chỉ import `@/features/<x>` (index.ts). Route file = 1 dòng: `export { XScreen as default } from '@/features/x';`.
- Điều hướng bằng `PATHS` + `navigation` (`@/core/navigation`), không viết chuỗi path tay.
- ESLint boundaries sẽ báo lỗi khi import sai tầng — sửa kiến trúc, đừng tắt rule.

## Quy ước

- **Style**: chỉ dùng theme Unistyles (`StyleSheet.create((theme, rt) => …)`, `useUnistyles()`): `theme.colors.*`, `theme.space[n]`, `theme.radius.*`, `theme.size.*`, `<Text variant=…>`. Không hardcode màu, cỡ chữ, khoảng cách.
- **Component**: tìm trong `@/design-system` và `@/shared` trước khi viết mới (Button, ListRow, EmptyState, ErrorView, Skeleton, TextField, ChoiceField, FormSheet, useUndoableDelete, ScreenHeader…).
- **i18n**: mọi chuỗi hiển thị qua i18next có kiểu. Thêm key vào **cả** `src/core/i18n/locales/vi.ts` và `en.ts`. Dùng `useTranslation('ns')` / `i18n.getFixedT(null, 'ns')` — dạng `'ns:key'` không qua typecheck.
- **Đủ state** cho mỗi màn: loading (skeleton), empty, error + thử lại, pull-to-refresh, đang gửi, thành công (toast). Có `accessibilityLabel/Role` và `testID`.
- **Cấm**: `any`, `console.log` (dùng `logger`), TODO trống, code chết, `import()` trong type annotation (dùng `import type * as X`).
- Tên file: component `PascalCase.tsx`, còn lại `kebab-case.ts`; hook `use-x.ts` export `useX`.
- Test: domain (thuần), data (MSW `setupMockServer`), màn (`renderWithProviders`), helper ở `@/test` (`createTestContainer`, `signInAs`, `DEMO_PINS`). Mock hàm có tham số: ghi kiểu tham số tường minh cho `jest.fn`.
- Shell Windows: backtick trong `node -e "…"` bị shell nuốt — viết file bằng heredoc `<<'EOF'` hoặc công cụ Write.
- Commit: Conventional Commits (commitlint), lint-staged chạy khi commit.
- Quyết định kỹ thuật mới → `docs/DECISIONS.md`; giả định về thiết kế → `docs/DESIGN_ANALYSIS.md`.
