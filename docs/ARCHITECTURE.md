# Kiến trúc

Tài liệu cho dev mobile làm việc trên dự án. Lý do của từng lựa chọn: `docs/DECISIONS.md`.

Clean Architecture theo **feature**: mỗi tính năng là một thư mục `src/features/<x>` gồm ba tầng (domain, data, presentation). Phần hạ tầng dùng chung nằm ở `core/`, `design-system/` và `shared/`. `composition/` nối tất cả lại.

## 1. Thư mục

```
index.ts                 polyfill → src/bootstrap → expo-router/entry
src/
├── app/                 Route Expo Router. Chỉ layout + file re-export màn hình của feature
├── bootstrap/           Side effect lúc khởi động: đăng ký theme Unistyles, bật mock API
├── composition/         Composition root: createContainer(infra), DIProvider, AppProviders
├── core/                Hạ tầng, không biết gì về nghiệp vụ
│   ├── types, utils     "core-pure": TypeScript thuần (Result, AppError, Role, format…)
│   ├── config           env (zod), CONSTANTS
│   ├── network          HttpClient (axios): token, refresh, retry, map lỗi → AppError
│   ├── auth             SessionManager, token store (SecureStore), session store (Zustand)
│   ├── query            QueryClient, persister MMKV, QUERY_ROOTS, unwrap
│   ├── storage          MMKV, SecureStore, adapter Zustand
│   ├── i18n             i18next có kiểu, ngôn ngữ đã lưu
│   ├── navigation       PATHS, guard theo role, deep link, pending redirect
│   ├── notifications    push / local: platform, service, payload, điều hướng
│   ├── error            ErrorBoundary, reporter (Sentry), thông điệp lỗi
│   ├── analytics, logger, updates (OTA), di (createInfrastructure)
├── design-system/       Token, theme sáng/tối, component, icon (không có nghiệp vụ)
├── shared/              Ghép design-system với core: ScreenHeader, RoleTabBar, FormSheet, useUndoableDelete…
├── features/<x>/        domain/ · data/ · presentation/ · di.ts · index.ts
├── mocks/               Backend giả (MSW handlers + DB trong bộ nhớ)
└── test/                Hạ tầng test: MSW server, container test, render, signInAs
```

## 2. Các tầng và hướng phụ thuộc

```mermaid
flowchart TB
  subgraph Feature["src/features/&lt;x&gt;"]
    P[presentation<br/>screens · hooks · query keys]
    D[domain<br/>entities · use cases · repository interface]
    DA[data<br/>DTO zod · API · repository impl]
    DI[di.ts<br/>createXModule]
    IDX[index.ts<br/>public API]
  end
  APP[src/app<br/>routes] --> IDX
  APP --> COMP
  COMP[composition<br/>container · DIProvider] --> DI
  DI --> DA
  DI --> D
  P --> D
  P --> COMP
  P --> DS[design-system]
  P --> SH[shared]
  DA --> D
  DA --> CORE[core]
  D --> PURE[core/types · core/utils]
  SH --> DS
  SH --> CORE
  CORE --> PURE
  IDX --> P
```

Luật (eslint-plugin-boundaries chặn lúc lint):

- **domain** chỉ phụ thuộc `core/types` và `core/utils`. Không React, React Native, Expo, axios.
- **data** cài đặt interface repository của domain bằng `HttpClient`, `SessionManager`… của core. DTO được kiểm tra bằng zod rồi map sang entity.
- **presentation** gọi use case qua `useUseCases()` (context của composition), **không bao giờ** import `data/`.
- Feature khác và route chỉ được import `src/features/<x>/index.ts`.
- `composition` là nơi duy nhất import `src/features/*/di.ts`.
- `core` không import feature. Feature gắn hành vi vào core qua callback: `session.onSignOut(...)`, `QUERY_ROOTS`, payload thông báo.

## 3. Luồng dữ liệu

```mermaid
sequenceDiagram
  participant S as Screen
  participant H as hook (TanStack Query)
  participant U as use case
  participant R as repository impl
  participant A as API (HttpClient)
  S->>H: useTables()
  H->>U: unwrap(tables.list())
  U->>R: repository.list()
  R->>A: GET /tables
  A-->>R: Result<TableDto[], AppError>
  R-->>U: Result<Table[], AppError> (DTO → entity)
  U-->>H: Result (quy tắc nghiệp vụ, sắp xếp…)
  H-->>S: data / isPending / error (AppError)
```

- **Không throw qua ranh giới tầng**: repository và use case trả `Result<T, AppError>`. Chỉ `unwrap` trong hook query mới đổi lỗi thành exception để TanStack Query xử lý. `Register.defaultError = AppError` nên `query.error` có kiểu sẵn.
- **AppError.kind** (`network`, `timeout`, `unauthorized`, `forbidden`, `notFound`, `validation`, `conflict`, `rateLimited`, `server`, `unknown`) quyết định UI: nút thử lại, lỗi dưới field, toast. Câu chữ lấy từ namespace i18n `errors`.
- **Server state** do TanStack Query giữ, cache lưu xuống MMKV (đọc lại được khi offline). Key luôn bắt đầu bằng `QUERY_ROOTS.<x>` để push notification và đăng xuất làm mới hoặc xoá đúng nhóm.
- **Client state** dùng Zustand: phiên đăng nhập, ngôn ngữ, theme, giỏ order. Store cần giữ qua lần mở app sau thì lưu bằng MMKV.
- **"Realtime"**: polling khi màn đang hiển thị kết hợp push để invalidate query (D12).

## 4. Khởi động

```mermaid
flowchart LR
  A[index.ts<br/>polyfill] --> B[bootstrap<br/>theme · mock API]
  B --> C[app/_layout<br/>createContainer createInfrastructure]
  C --> D[session.restore]
  D --> E{signedIn?}
  E -- no --> F[/login/]
  E -- yes --> G[/ → resolvePostSignIn<br/>pending deep link hoặc màn chính của role/]
```

`AppProviders` lồng: GestureHandler → i18n → PersistQueryClient → DI → ErrorBoundary → ForceUpdateGate → app, cùng OfflineBanner và các host overlay (toast / dialog / sheet).

## 5. Điều hướng

- `src/app/(auth)`: đăng nhập. `src/app/(main)/{waiter,chef,manager}`: tab theo role, mỗi nhóm được bảo vệ bằng `Stack.Protected guard={role === 'x'}`.
- Mọi đường dẫn tạo từ `PATHS` (`core/navigation/paths.ts`); `accessFor(path)` cho biết route là public, chỉ cần đăng nhập, hay chỉ dành cho một role.
- Deep link và tap thông báo đi qua `normalizeIncomingPath` → `resolveIncomingPath`: mở ngay, hoãn tới khi đăng nhập (pending redirect), hoặc từ chối với toast "Không có quyền".
- Phone: tab bar dưới. Tablet (≥ 768): sidebar trái (`shared/navigation/RoleTabBar`).

## 6. Test

| Tầng         | Công cụ                                           | Ví dụ                                  |
| ------------ | ------------------------------------------------- | -------------------------------------- |
| domain       | Jest thuần                                        | `features/auth/domain/__tests__`       |
| data         | MSW (`setupMockServer`) + container test          | `features/auth/data/__tests__`         |
| presentation | RNTL + `renderWithProviders`                      | `features/auth/presentation/__tests__` |
| điều hướng   | `expo-router/testing-library` trên cây route thật | `src/test/__tests__/routing.test.tsx`  |
| E2E          | Maestro                                           | `.maestro/`                            |

Test dùng chính mock API của app (`src/mocks`) qua `msw/node`, nên test và app chạy mock luôn cùng hợp đồng API.
