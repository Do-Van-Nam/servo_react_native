# Thêm một feature mới

Tài liệu cho dev mobile thêm tính năng vào template. Kiến trúc tổng thể: `docs/ARCHITECTURE.md`.

## 1. Sinh khung bằng generator

```bash
npm run gen:feature -- loyalty-points --entity Reward --route "(main)/manager/loyalty"
```

| Tham số           | Ý nghĩa                                                                     |
| ----------------- | --------------------------------------------------------------------------- |
| `loyalty-points`  | Tên feature, kebab-case → thư mục `src/features/loyalty-points`             |
| `--entity Reward` | Tên entity domain (PascalCase). Mặc định `<Feature>Item`                    |
| `--route <path>`  | Tạo file route một dòng `src/app/<path>.tsx` re-export màn hình của feature |
| `--dry-run`       | Chỉ in danh sách file sẽ tạo / sửa                                          |

Generator tạo một feature **chạy được ngay**: màn danh sách (loading skeleton, empty, error + thử lại, kéo để làm mới) đọc `GET /<feature>` → `{ items }`, kèm test domain, data (MSW) và màn hình. Nó cũng tự nối các chỗ dùng chung:

- `QUERY_ROOTS.<feature>` trong `src/core/query/keys.ts`
- `<feature>: create<Feature>Module(infra)` trong `src/composition/container.ts`
- namespace i18n `<feature>` trong `src/core/i18n/locales/vi.ts` và `en.ts`

rồi chạy `eslint --fix` trên mọi file vừa đụng tới.

## 2. Cấu trúc sinh ra

```
src/features/loyalty-points/
├── domain/                      # TypeScript thuần: không React, không axios, không Expo
│   ├── reward.ts                # entity + quy tắc nghiệp vụ (hàm thuần)
│   ├── loyalty-points-repository.ts   # interface repository (port)
│   ├── use-cases.ts             # createLoyaltyPointsUseCases(repository)
│   └── index.ts
├── data/
│   ├── reward-dto.ts            # zod schema của API + mapper DTO → entity
│   ├── loyalty-points-api.ts    # remote data source (HttpClient)
│   └── loyalty-points-repository-impl.ts
├── presentation/
│   ├── query-keys.ts            # key TanStack Query, bắt đầu bằng QUERY_ROOTS.loyaltyPoints
│   ├── hooks/use-reward-list.ts # useQuery + unwrap(useCase)
│   ├── screens/LoyaltyPointsScreen.tsx
│   └── index.ts
├── di.ts                        # createLoyaltyPointsModule(infra): api → repository → use cases
└── index.ts                     # public API: thứ duy nhất feature khác / route được import
```

Mỗi tầng có `__tests__/` riêng.

## 3. Hoàn thiện theo từng bước

1. **API**: sửa `data/*-dto.ts` theo hợp đồng backend thật. Thêm endpoint vào mock (`src/mocks/handlers.ts`, dữ liệu trong `src/mocks/db.ts`) để app chạy được với `npm run start:mock`.
2. **Domain**: thêm trường cho entity, quy tắc nghiệp vụ dạng hàm thuần, use case mới (tạo / sửa / xoá…). Use case và repository luôn trả `Result<T, AppError>`, không throw.
3. **Presentation**:
   - Query: `useQuery({ queryKey, queryFn: () => unwrap(useCase()) })`.
   - Mutation: `useMutation`; cập nhật optimistic thì làm theo `features/notifications/presentation/hooks/use-notification-prefs.ts`.
   - Xoá có Hoàn tác 10 giây: `useUndoableDelete` (`@/shared`).
   - Form trong sheet: `FormSheet` (`@/shared`) + react-hook-form + zod.
   - Màn hình dùng component trong `@/design-system`, màu, khoảng cách và chữ lấy từ theme (`theme.colors.*`, `theme.space[*]`, `variant` của `Text`). Không hardcode màu hay cỡ chữ.
4. **i18n**: dịch namespace mới ở `vi.ts` (nguồn kiểu) và `en.ts` (thiếu key là lỗi typecheck). Trong component dùng `useTranslation('<namespace>')`; ngoài React dùng `i18n.getFixedT(null, '<namespace>')`.
5. **Route**:
   - File route chỉ re-export màn hình: `export { XScreen as default } from '@/features/x';`.
   - Đăng ký route trong `_layout.tsx` chứa nó (tab hoặc stack).
   - Thêm builder vào `PATHS` (`src/core/navigation/paths.ts`) nếu feature khác cần điều hướng tới.
   - Thêm route vào `accessFor` nếu nó chỉ dành cho một role.
6. **Realtime / push** (nếu cần): thêm loại payload vào `src/core/notifications/payload.ts` (route + query cần làm mới). Xem `docs/NOTIFICATIONS.md`.
7. **Kiểm tra**: `npm run typegen && npm run typecheck && npm run lint && npm test`.

## 4. Luật phụ thuộc (eslint-plugin-boundaries chặn khi sai)

| Từ                     | Được import                                                                 |
| ---------------------- | --------------------------------------------------------------------------- |
| `feature/domain`       | `core/types`, `core/utils`, domain cùng feature                             |
| `feature/data`         | `core/*`, domain / data cùng feature                                        |
| `feature/presentation` | `core/*`, `design-system`, `shared`, `composition`, domain cùng feature     |
| `src/app` (route)      | `src/features/*/index.ts`, `composition`, `design-system`, `shared`, `core` |
| feature khác           | chỉ `src/features/<x>/index.ts`                                             |
| `composition`          | `core`, `design-system`, `shared` và `src/features/*/di.ts`                 |

Presentation **không bao giờ** import `data/`: mọi thứ đi qua use case lấy từ `useUseCases()`.

## 5. Checklist trước khi mở PR

- [ ] Đủ state: loading, empty, error + thử lại, offline (banner toàn cục), đang gửi, thành công (toast).
- [ ] Có `accessibilityLabel` / `accessibilityRole` cho phần tử bấm được, `testID` cho test và Maestro.
- [ ] Không `any`, không `console.log` (dùng `logger`), không TODO bỏ trống.
- [ ] Test domain + data (MSW) + màn hình; thêm flow Maestro vào `.maestro/` nếu là luồng chính.
- [ ] Ghi quyết định mới vào `docs/DECISIONS.md` và giả định về thiết kế vào `docs/DESIGN_ANALYSIS.md`.
