# Servo — Phân tích thiết kế (Phase 0)

> Nguồn: `design/design_handoff_servo_restaurant_os/` (README handoff + `Servo.dc.html` prototype, logic trong `<script data-dc-script>`).
> Fidelity: **high** — màu, typography, spacing, radius, tương tác là bản cuối.
> Trạng thái tài liệu: bản nháp chờ duyệt. Cột **Tiến độ** sẽ được cập nhật ở Phase 6.

## 0. Tóm tắt sản phẩm

Servo là "Restaurant OS" cho nhân viên nhà hàng, **3 vai trò** dùng chung một app:

| Vai trò           | Thiết bị mặc định | Việc chính                                                              |
| ----------------- | ----------------- | ----------------------------------------------------------------------- |
| Waiter (Phục vụ)  | Phone             | Sơ đồ bàn → gọi món → gửi bếp → theo dõi đơn → mang món ra → thanh toán |
| Chef (Bếp)        | Tablet            | Hàng đợi 3 cột Chờ nhận / Đang làm / Sẵn sàng, cảnh báo trễ             |
| Manager (Quản lý) | Tablet            | Dashboard doanh thu, CRUD nhân sự / món / bàn                           |

Cả 3 vai trò phải chạy được trên **phone và tablet** (phone: bottom tab bar; tablet: sidebar 216px). Song ngữ **VI/EN**, đổi tức thì cả text, tên món, định dạng tiền.

---

## 1. Danh sách màn hình

Quy ước route: Expo Router, nhóm `(auth)` / `(main)`; trong `(main)` mỗi vai trò là một **segment thật** (`waiter/`, `chef/`, `manager/` — để URL deep link là `/waiter/tables`) được bảo vệ bằng `Stack.Protected guard={role === 'x'}`.

### 1.1 Auth

| #   | Màn          | Route                                          | Feature | Dữ liệu                                     | State UI                                                                                                      | Hành động                                                            |
| --- | ------------ | ---------------------------------------------- | ------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| A1  | Chọn vai trò | `/(auth)/login` → `/login`                     | `auth`  | Danh sách role (tĩnh: tag, màu, tên, mô tả) | default, pressed card                                                                                         | Chọn role → A2; đổi VI/EN                                            |
| A2  | Nhập PIN     | `/(auth)/login/pin?role=waiter` → `/login/pin` | `auth`  | role đang chọn                              | 0–4 chấm, **đang xác thực** (\*), **PIN sai** (\*: rung + chấm đỏ + text lỗi), **bị khoá tạm** (\*), lỗi mạng | Bấm phím, ⌫, đủ 4 số → `POST /auth/pin-login`; "← Chọn vai trò khác" |

### 1.2 Waiter (`src/app/(main)/waiter/…`, Tabs)

| #   | Màn                    | Route                                                                      | Feature    | Dữ liệu                                                             | State UI                                                                                                                                      | Hành động                                                                                                                              |
| --- | ---------------------- | -------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| W1  | Sơ đồ bàn (Map / List) | `/waiter/tables` (tab "Bàn")                                               | `tables`   | `tables[]` + số đơn mở theo bàn                                     | loading (skeleton ô bàn), empty (chưa có bàn), error + retry, pull-to-refresh                                                                 | Toggle Map/List (lưu MMKV); tap bàn → W2 với bàn đó (giỏ reset); (\*) long-press bàn đang phục vụ → "Yêu cầu tính tiền"                |
| W2  | Gọi món                | `/waiter/order?tableId=…` (tab "Gọi món", có nút back → W1)                | `ordering` | `categories[]`, `dishes[]` theo danh mục, giỏ local                 | loading skeleton card món, empty danh mục, error; món hết hàng (nút ✕, chữ xám); (\*) chưa chọn bàn → EmptyState "Chọn bàn trước" + nút về W1 | Chọn danh mục; ＋ thêm món (hết hàng → toast "Món tạm hết"); mở Cart sheet                                                             |
| W2a | Cart sheet             | bottom sheet trong W2 (không phải route)                                   | `ordering` | giỏ: lines {dish, qty, notes[]}                                     | trống ("Chưa có món nào"), nút Gửi bếp disabled khi trống / **đang gửi**                                                                      | −/＋ số lượng (về 0 thì xoá), toggle chip ghi chú, Gửi bếp → `POST /orders` → bàn thành serving, chuyển W3, toast "Đã gửi bếp · #1049" |
| W3  | Trạng thái đơn         | `/waiter/orders` (tab "Đơn", badge = số đơn ready)                         | `orders`   | đơn chưa served (của nhà hàng; (\*) lọc theo waiter khi có backend) | loading, empty ("Không có đơn"), error, pull-to-refresh, realtime (poll/push)                                                                 | "Đã mang ra bàn" (chỉ đơn ready, pulse) → served, ẩn khỏi danh sách (**optimistic**)                                                   |
| W4  | Hóa đơn / Thanh toán   | `/waiter/bill?tableId=…` (tab "Hóa đơn")                                   | `billing`  | bàn không trống, dòng hóa đơn của bàn, subtotal / VAT 8% / tổng     | loading, empty (không có bàn cần thanh toán), error; nút xác nhận disabled khi chưa chọn phương thức / **đang gửi**                           | Chọn bàn (chip), chọn phương thức, "Xác nhận thu {tổng}" → `POST /payments` → bàn free, xoá đơn của bàn → W5                           |
| W5  | Biên nhận              | `/waiter/bill/receipt/[paymentId]` (stack trong tab Hóa đơn, có back → W4) | `billing`  | receipt {invoiceNo, method, total, tableName}                       | loading, error                                                                                                                                | In hóa đơn (toast), Gửi qua Zalo/email (toast), Về sơ đồ bàn → W1                                                                      |

### 1.3 Chef (`src/app/(main)/chef/…`, Tabs)

| #   | Màn          | Route                                           | Feature   | Dữ liệu                                              | State UI                                                                                                                                                                           | Hành động                                                                                    |
| --- | ------------ | ----------------------------------------------- | --------- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| C1  | Hàng đợi bếp | `/chef/queue` (tab "Hàng đợi", badge = pending) | `kitchen` | đơn pending/cooking/ready, ngưỡng trễ (mặc định 15') | tablet: 3 cột; phone: segmented filter 1 cột; cột rỗng (dashed "Không có đơn"); badge TRỄ + giờ đỏ khi ≥ ngưỡng; loading / error / pull-to-refresh; thời gian chờ tự tăng mỗi phút | "Nhận đơn" (pending→cooking), "Hoàn thành" (cooking→ready, push cho waiter) — **optimistic** |
| C2  | Đã xong      | `/chef/ready` (tab "Đã xong", badge = ready)    | `kitchen` | đơn ready (\*)                                       | loading, empty, error                                                                                                                                                              | Chỉ xem (đơn ready đã "Đã báo phục vụ")                                                      |

(\*) Prototype cho tab "Đã xong" của bếp dùng lại view "Trạng thái đơn" của waiter. Giả định: C2 hiển thị danh sách đơn **ready** (chưa được mang ra) dùng chung component `OrderCard`.

### 1.4 Manager (`src/app/(main)/manager/…`, Tabs)

| #   | Màn                              | Route                                                                                                                                            | Feature                     | Dữ liệu                                                                                                                                     | State UI                                                                                             | Hành động                                                                              |
| --- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| M1  | Tổng quan                        | `/manager/dashboard` (tab "Tổng quan")                                                                                                           | `dashboard`                 | doanh thu hôm nay + delta, số đơn + TB/đơn, bàn đang phục vụ / tổng, đơn trong bếp; doanh thu theo giờ 11h–18h; tình trạng bàn (%); top món | skeleton stat/chart, error + retry, pull-to-refresh                                                  | Chỉ xem                                                                                |
| M2  | Nhân sự                          | `/manager/staff` (tab "Nhân sự")                                                                                                                 | `staff`                     | `staff[]`                                                                                                                                   | loading, empty, error, pull-to-refresh, pagination                                                   | ＋ Thêm, Sửa → M5 form; Xóa → toast có **Hoàn tác 10s**                                |
| M3  | Món ăn                           | `/manager/menu` (tab "Món ăn")                                                                                                                   | `menu`                      | `dishes[]`, lọc danh mục                                                                                                                    | loading, empty, error, pull-to-refresh, pagination                                                   | Lọc danh mục; toggle Còn/Hết hàng (**optimistic**); ＋ Thêm / Sửa → M5; Xóa + Hoàn tác |
| M4  | Bàn                              | `/manager/tables` (tab "Bàn")                                                                                                                    | `tables`                    | `tables[]`                                                                                                                                  | loading, empty, error, pull-to-refresh                                                               | ＋ Thêm / Sửa → M5; Xóa + Hoàn tác (\*: chặn xoá bàn đang phục vụ)                     |
| M5  | Form sheet (Món / Nhân sự / Bàn) | `/manager/staff/form?id=…`, `/manager/menu/form?id=…`, `/manager/tables/form?id=…` — `presentation: 'formSheet'` (modal route để deep link được) | `staff` / `menu` / `tables` | entity khi sửa                                                                                                                              | validate zod (lỗi i18n dưới field), Lưu disabled khi đang gửi / form chưa đổi, bàn phím đẩy nội dung | Hủy / Lưu → toast "Đã thêm mới" / "Đã lưu thay đổi"                                    |

Trường form:

- **Món**: Tên VI (bắt buộc), Tên EN, Giá VND (số nguyên > 0), Danh mục (chip), Trạng thái (Còn / Hết hàng).
- **Nhân sự**: Họ tên (bắt buộc), SĐT (VN, 10 số), Phân quyền (Phục vụ / Bếp / Quản lý), Ca làm (Sáng / Chiều / Tối) — (\*) thêm trường PIN 4 số khi tạo mới, vì đăng nhập bằng PIN.
- **Bàn**: Số bàn (bắt buộc, duy nhất), Sức chứa (1–30), Khu vực (Trong nhà / Ngoài trời / Phòng VIP).

### 1.5 Màn bổ sung (không có trong thiết kế — cần cho template / yêu cầu nền tảng)

Dựng bằng design token + component sẵn có, cùng phong cách.

| #   | Màn                        | Route                                                                                    | Lý do                                                                                                                                                                                 |
| --- | -------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| X1  | Tài khoản (sheet)          | `/account` (`presentation: 'formSheet'`), mở khi bấm avatar ở top bar / thẻ user sidebar | Thiết kế không có chỗ **đăng xuất** trong app (nút "Đổi role" nằm ngoài khung prototype). Gồm: thông tin user + ca, Ngôn ngữ, Giao diện (Hệ thống / Tối / Sáng), Thông báo, Đăng xuất |
| X2  | Giải thích quyền thông báo | `/notifications/permission` (modal)                                                      | Phase 5: màn giải thích trước popup hệ thống, trạng thái bị từ chối → mở Settings                                                                                                     |
| X3  | Cài đặt thông báo          | `/notifications/settings`                                                                | Phase 5: bật/tắt từng loại (đơn sẵn sàng, đơn mới, đơn trễ, thanh toán)                                                                                                               |
| X4  | 404                        | `+not-found`                                                                             | Phase 4                                                                                                                                                                               |
| X5  | Design system (dev)        | `/_dev/design-system`                                                                    | Phase 2, chỉ `APP_ENV=development`                                                                                                                                                    |
| X6  | Cập nhật bắt buộc          | overlay toàn màn                                                                         | Phase 3: OTA ép cập nhật                                                                                                                                                              |

Không có màn danh sách thông báo trong thiết kế → **không** làm feature "notifications list"; thông báo chỉ dẫn đến màn đích (xem §2.3).

---

## 2. Điều hướng

### 2.1 Sơ đồ tổng

```mermaid
flowchart TD
  Boot[Splash: bootstrap session, i18n, theme, OTA] --> G{Có session?}
  G -- Không --> A1[/login: Chọn vai trò/]
  A1 --> A2[/login/pin?role/]
  A2 -- PIN đúng --> R{role}
  A2 -- "← Chọn vai trò khác" --> A1
  G -- Có --> R

  R -- waiter --> WT
  R -- chef --> CT
  R -- manager --> MT

  subgraph WT[Waiter Tabs]
    W1[tables] --> W2[order?tableId]
    W2 --> W2a((Cart sheet))
    W2a -- Gửi bếp --> W3[orders]
    W4[bill?tableId] --> W5[bill/receipt/:paymentId]
    W5 -- Về sơ đồ bàn --> W1
  end
  subgraph CT[Chef Tabs]
    C1[queue]
    C2[ready]
  end
  subgraph MT[Manager Tabs]
    M1[dashboard]
    M2[staff] --> M5s((staff/form))
    M3[menu] --> M5m((menu/form))
    M4[tables] --> M5t((tables/form))
  end

  WT & CT & MT -. avatar .-> X1((account sheet))
  X1 -- Đăng xuất --> A1
  X1 --> X3[notifications/settings]
```

- Phone (< 768dp chiều rộng): bottom tab bar. Tablet (≥ 768dp): sidebar trái 216px (`tabBarPosition: 'left'` + tab bar tuỳ biến).
- Back Android: trong tab về tab gốc của stack; ở tab gốc → thoát app (hành vi mặc định). W2 back → W1, W5 back → W4 (đúng như prototype).
- Role guard: route của role khác bị chặn bằng `Stack.Protected`; truy cập sai role (vd. deep link) → về màn chính của role hiện tại.

### 2.2 Deep link

Scheme: `servo://` (staging `servo-stg://`, dev `servo-dev://`). Universal / App link: `https://app.example.com/…` (placeholder).

| Link                                   | Màn                          | Cần đăng nhập / role |
| -------------------------------------- | ---------------------------- | -------------------- |
| `servo://login`                        | A1                           | Không                |
| `servo://waiter/tables`                | W1                           | waiter               |
| `servo://waiter/order?tableId=4`       | W2                           | waiter               |
| `servo://waiter/orders?highlight=1049` | W3, cuộn tới + nhấp nháy đơn | waiter               |
| `servo://waiter/bill?tableId=3`        | W4                           | waiter               |
| `servo://chef/queue?highlight=1049`    | C1                           | chef                 |
| `servo://manager/dashboard`            | M1                           | manager              |
| `servo://manager/menu/form?id=201`     | M5                           | manager              |

Chưa đăng nhập → lưu đích (`pendingRedirect`) → login → chuyển tới đích nếu role khớp; nếu không khớp → màn chính của role + toast "Không có quyền truy cập".

### 2.3 Thông báo → màn

| `type`                | Người nhận           | `data`               | Route                              |
| --------------------- | -------------------- | -------------------- | ---------------------------------- |
| `order.ready`         | Waiter phụ trách bàn | `{orderId, tableId}` | `/waiter/orders?highlight=orderId` |
| `order.created`       | Chef                 | `{orderId, tableId}` | `/chef/queue?highlight=orderId`    |
| `order.late`          | Chef, Manager        | `{orderId}`          | `/chef/queue?highlight=orderId`    |
| `table.billRequested` | Waiter               | `{tableId}`          | `/waiter/bill?tableId=…`           |
| `payment.completed`   | Manager              | `{paymentId}`        | `/manager/dashboard`               |
| (sai schema)          | —                    | —                    | màn chính của role                 |

Foreground: `order.ready`, `order.created` → in-app toast; loại còn lại → banner hệ thống. Nhận push → invalidate query `orders`, `tables`, `dashboard` tương ứng.

---

## 3. Design token

Thiết kế **chỉ có dark theme** (nền `#000`). Prompt yêu cầu light/dark → theme dark = đúng thiết kế; theme light **suy ra** theo cùng hệ (xem §6, giả định G1). Mặc định: **Dark** (không theo hệ thống) để khớp thiết kế; người dùng chọn được Hệ thống / Tối / Sáng.

### 3.1 Primitive palette

| Nhóm           | Token                                                                                                                 | Hex       |
| -------------- | --------------------------------------------------------------------------------------------------------------------- | --------- |
| Neutral        | `black`                                                                                                               | `#000000` |
|                | `gray.950`                                                                                                            | `#08080A` |
|                | `gray.925`                                                                                                            | `#0E0E10` |
|                | `gray.900`                                                                                                            | `#1C1C1E` |
|                | `gray.800`                                                                                                            | `#2C2C2E` |
|                | `gray.750`                                                                                                            | `#3A3A3C` |
|                | `gray.700`                                                                                                            | `#48484A` |
|                | `gray.650`                                                                                                            | `#5A5A5C` |
|                | `gray.500`                                                                                                            | `#636366` |
|                | `gray.450`                                                                                                            | `#8E8E93` |
|                | `gray.400`                                                                                                            | `#98989F` |
|                | `white`                                                                                                               | `#FFFFFF` |
| Brand (indigo) | `brand.900`                                                                                                           | `#232A5C` |
|                | `brand.600`                                                                                                           | `#3D4A99` |
|                | `brand.500`                                                                                                           | `#4A58B5` |
|                | `brand.300`                                                                                                           | `#8FA3F3` |
|                | `brand.200`                                                                                                           | `#B3C0FF` |
|                | `brand.100`                                                                                                           | `#C9CFF3` |
| Green          | `green.500` `#34C759` · `green.950` `#08240F` · `green.900` `#0F2417` · `green.850` `#12301D` · `green.800` `#1E5232` |
| Orange         | `orange.500` `#FF9F0A` · `orange.950` `#2A1E05` · `orange.900` `#33240A` · `orange.800` `#5C4310`                     |
| Pink           | `pink.500` `#FF4D8D` · `pink.950` `#2A0F1B` · `pink.900` `#331222` · `pink.800` `#5C2440`                             |
| Red            | `red.500` `#FF6259` · `red.900` `#3A2020` · `red.950` `#1A1A1A` (chữ trên badge TRỄ)                                  |
| Gold           | `gold.700` `#8A6D00` · `gold.900` `#332800` · `gold.300` `#F0D264` · `gold.400` `#E5C15A`                             |
| Violet         | `violet.700` `#5B4B9E` · `violet.900` `#2A2352` · `violet.200` `#C4B8FF` · `violet.300` `#B0A2F0`                     |
| Toast          | `green.toastBg` `#0E2416`                                                                                             |

### 3.2 Semantic (dark)

| Semantic                                               | Giá trị                                                        | Dùng ở                                           |
| ------------------------------------------------------ | -------------------------------------------------------------- | ------------------------------------------------ |
| `bg.app`                                               | black                                                          | Nền app, top bar, tab bar                        |
| `bg.page`                                              | gray.950                                                       | Nền ngoài                                        |
| `bg.sidebar`                                           | gray.925                                                       | Sidebar tablet                                   |
| `bg.overlay`                                           | rgba(0,0,0,.6)                                                 | Overlay sheet                                    |
| `surface.1`                                            | gray.900                                                       | Card, sheet, input track                         |
| `surface.2`                                            | gray.800                                                       | Chip inactive, nút phụ, dòng giỏ, input          |
| `surface.3`                                            | gray.750                                                       | Nút −, chip ghi chú, divider                     |
| `border.subtle`                                        | gray.900                                                       | Viền top bar / tab bar                           |
| `border.default`                                       | gray.800                                                       | Viền card                                        |
| `border.strong`                                        | gray.700                                                       | Viền chấm PIN, nút outline, grabber              |
| `border.input`                                         | gray.750                                                       | Viền input                                       |
| `text.primary`                                         | white                                                          |                                                  |
| `text.secondary`                                       | gray.400                                                       |                                                  |
| `text.tertiary`                                        | gray.500                                                       |                                                  |
| `text.inverse`                                         | black                                                          | Chữ trên nút trắng, badge                        |
| `text.onAccentMuted`                                   | brand.100                                                      | Subtitle trên cart bar                           |
| `text.link`                                            | brand.300                                                      |                                                  |
| `brand.default`                                        | brand.600                                                      | Nút chính màu, chip active, segmented active     |
| `brand.strong`                                         | brand.500                                                      | Cột cao nhất, viền phương thức chọn              |
| `brand.soft`                                           | brand.900                                                      | Sidebar item active, phương thức chọn            |
| `action.primary.bg/fg`                                 | white / black                                                  | Nút pill trắng (Gửi bếp, Lưu, Nhận đơn, ＋ Thêm) |
| `action.disabled.bg/fg`                                | gray.650 / gray.450                                            |                                                  |
| `status.success` / `.on` / `.bg` / `.border` / `.chip` | green.500 / green.950 / green.900 / green.800 / green.850      | Bàn trống, đơn ready, còn hàng                   |
| `status.warning` (tương tự)                            | orange.500 / orange.950 / orange.950 / orange.800 / orange.900 | Bàn đang phục vụ, đơn cooking                    |
| `status.attention`                                     | pink.500 / — / pink.950 / pink.800 / pink.900                  | Bàn chờ thanh toán                               |
| `status.danger` / `.bg`                                | red.500 / red.900                                              | Xoá, hết hàng, trễ                               |
| `status.neutral`                                       | gray.400 / surface.2                                           | Đơn pending, served                              |
| `note.bg`                                              | gold.700                                                       | Chip ghi chú active, ghi chú ở ticket            |
| `role.waiter.tile/chipBg/chipFg/avatar`                | brand.600 / brand.900 / brand.200 / brand.300                  |
| `role.chef.*`                                          | gold.700 / gold.900 / gold.300 / gold.400                      |
| `role.manager.*`                                       | violet.700 / violet.900 / violet.200 / violet.300              |
| `toast.bg` / `toast.border`                            | green.toastBg / green.500                                      |
| `gradient.login`                                       | radial 120%×80% @ 50% 0%: brand.900 → black 70%                |

### 3.3 Semantic (light — suy ra, giả định G1)

`bg.app #F2F2F7`, `bg.sidebar #FFFFFF`, `surface.1 #FFFFFF`, `surface.2 #E9E9EE`, `surface.3 #DCDCE2`, `border.subtle #E5E5EA`, `border.strong #C7C7CC`, `text.primary #000`, `text.secondary #5F5F66`, `text.tertiary #8E8E93`, `action.primary` = brand.600 / white (vì nút trắng không dùng được trên nền sáng), status giữ màu chính nhưng bg/chip dùng tint sáng (vd. success.bg `#E6F7EA`, chip `#D3F2DA`, chữ `#1E7A36` để đạt AA). Bảng đầy đủ sẽ nằm trong `design-system/tokens/semantic.light.ts`.

### 3.4 Typography

Font hệ thống (SF Pro trên iOS, Roboto trên Android) — **không nhúng font tuỳ biến**. Thang:

| Token      | Size / weight / letter-spacing | Dùng                                                      |
| ---------- | ------------------------------ | --------------------------------------------------------- |
| `display`  | 34 / 800 / -0.02em             | "Servo" ở login                                           |
| `numberXl` | 28 / 800 / -0.01em             | Tổng cộng, giá trị stat                                   |
| `numberLg` | 26 / 800                       | Tạm tính ở cart sheet                                     |
| `titleXl`  | 24 / 700                       | "Thanh toán thành công", tiêu đề sheet                    |
| `titleLg`  | 22 / 700–800                   | Tên role ở PIN, tên bàn admin, phím PIN (22/600)          |
| `titleMd`  | 20 / 700 / -0.01em             | Screen title, logo sidebar (20/800), tên bàn map (20/800) |
| `titleSm`  | 18 / 700                       | Role card, "Bàn B02" (18/800)                             |
| `amount`   | 17 / 800                       | Tổng ở cart bar                                           |
| `bodyLg`   | 16 / 600                       | Tên món, subtitle login (16/400)                          |
| `body`     | 15 / 600–700                   | Nút, chip, giá, item sidebar                              |
| `bodySm`   | 14 / 400–700                   | Phụ                                                       |
| `label`    | 13 / 600 / uppercase / 0.06em  | Section label, label form                                 |
| `caption`  | 12 / 400–700                   | Subtitle, meta, tab label (12/600), VI/EN (12/700)        |
| `micro`    | 11 / 400–800                   | Meta ô bàn, badge (11/800), ca                            |
| `nano`     | 10                             | Placeholder "ẢNH"                                         |

Hỗ trợ dynamic type: `allowFontScaling` bật, `maxFontSizeMultiplier` 1.3 cho text thường, 1.0 cho phím PIN / badge.

### 3.5 Spacing, radius, shadow, motion, size

- **Spacing**: `0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 28, 36` → `space.xxs…` (tên theo index: `s4, s6, …`). Content padding 16 (top) × 18 (ngang), đáy 22.
- **Radius**: `pill 999`, `sheet 28`, `cardLg 22`, `xl 20`, `lg 18`, `md 16`, `sm 14`, `xs 8`.
- **Shadow** (iOS shadow*/Android elevation): `floating` 0 16 40 rgba(0,0,0,.55) (cart bar), `toast` 0 18 40 rgba(0,0,0,.6), `frame` 0 30 80 rgba(0,0,0,.6) (không dùng trên thiết bị thật).
- **Motion**: `screenIn` 280ms ease (opacity 0→1, translateY 10→0); `toastIn` 320ms bezier(.2,.8,.2,1) (translateY 24, scale .96); `sheetIn` 300ms bezier(.2,.8,.2,1); `pulse` 1.8s loop (ring 0→8px, alpha .55→0, `#34C759`); `progress` 400ms ease; toast tự ẩn 3400ms; PIN submit delay 160ms.
- **Size**: hit target tối thiểu 44; avatar 34; nút back 36; tile bàn list 44; ảnh món 56; nút ＋ món 48; nút −/＋ giỏ 42; tile role 52 (PIN 64); phím PIN 64; badge tab 20 / sidebar 22; chấm PIN 16; chấm trạng thái 10; tick biên nhận 76; sidebar 216; breakpoint tablet 768.
- **zIndex**: `content 0`, `floatingBar 10`, `tabBar 20`, `sheet 40`, `toast 50`, `offlineBanner 60`.

### 3.6 Icon

| Icon                                                                                    | Nguồn                                                                    | Dùng     |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | -------- |
| `plus`, `check`, `clock`, `chart`, `users`                                              | Path SVG từ DS (fill, viewBox crop `20.5 20.5 23 23`) — port nguyên path | Tab, nút |
| `grid`, `receipt`, `flame`, `plate`                                                     | Path nét tự vẽ (viewBox 24, stroke 1.8, round) — port nguyên path        | Tab      |
| `chevronRight` "›", `back` "‹", `close` "✕", `backspace` "⌫", `tick` (biên nhận, toast) | Vẽ thêm bằng SVG cùng nét 1.8 thay cho ký tự text                        |          |

Render bằng `react-native-svg`, component `<Icon name size color />`.

---

## 4. Component dùng chung (design-system)

| Component                             | Variant / state                                                                                                                                                                                                                                                       |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Text`                                | theo typography token, `color` semantic, `numberOfLines`                                                                                                                                                                                                              |
| `Button`                              | `primary` (trắng), `brand` (indigo), `secondary` (surface.2), `outline` (viền strong), `danger` (red.900/red.500), `success` (green/on-green, có `pulse`); size `sm` (Sửa/Xóa), `md` (13×20), `lg` (18 padding, full width); state pressed / disabled / loading; pill |
| `IconButton`                          | tròn 36 (back), vuông bo 16 (48, ＋ món), 42 (−/＋ giỏ)                                                                                                                                                                                                               |
| `Chip` / `ChipGroup`                  | selectable (brand / gold cho ghi chú), status chip (màu theo trạng thái), scroll ngang                                                                                                                                                                                |
| `SegmentedControl`                    | `lang` (VI/EN nhỏ, active trắng), `view` (Map/List, active brand), `filter` có count                                                                                                                                                                                  |
| `Card`                                | surface.1, radius 18/20/22, border tuỳ trạng thái                                                                                                                                                                                                                     |
| `Badge`                               | pill xanh 20/22, `pulse`                                                                                                                                                                                                                                              |
| `StatusDot`                           | 10px                                                                                                                                                                                                                                                                  |
| `Avatar`                              | initials, màu theo role, 34 / 44                                                                                                                                                                                                                                      |
| `RoleTile`                            | 44 / 52 / 64, tag 2 chữ                                                                                                                                                                                                                                               |
| `ListRow`                             | tile trái + title + meta + trailing                                                                                                                                                                                                                                   |
| `TextField`                           | label uppercase, input surface.2 viền 1.5, radius 16, lỗi, helper; hỗ trợ `numeric`                                                                                                                                                                                   |
| `ChoiceField`                         | label + chip group (form)                                                                                                                                                                                                                                             |
| `AppBar`                              | back tròn, title/subtitle, slot phải (LangSwitch + Avatar)                                                                                                                                                                                                            |
| `TabBar` (phone) / `Sidebar` (tablet) | icon, label, badge, active state, thẻ user                                                                                                                                                                                                                            |
| `BottomSheet`                         | overlay .6, radius 28, grabber 40×4, max-height 82%, tap overlay đóng, keyboard-aware                                                                                                                                                                                 |
| `Toast` (global)                      | icon tick 32, title + sub, success/error/info, có `action` (Hoàn tác)                                                                                                                                                                                                 |
| `Dialog` (global)                     | confirm / alert                                                                                                                                                                                                                                                       |
| `Skeleton`                            | rect / circle, shimmer nhẹ                                                                                                                                                                                                                                            |
| `EmptyState`                          | khung dashed "Không có đơn", icon + text + action                                                                                                                                                                                                                     |
| `ErrorView`                           | message + Thử lại                                                                                                                                                                                                                                                     |
| `OfflineBanner`                       |                                                                                                                                                                                                                                                                       |
| `ProgressBar`                         | 8px, animate width                                                                                                                                                                                                                                                    |
| `BarChart`                            | cột 150 cao, radius 8/8/4/4, highlight cột max                                                                                                                                                                                                                        |
| `StatCard`                            | label uppercase, value 28/800, delta màu                                                                                                                                                                                                                              |
| `PinPad` + `PinDots`                  | 3 cột, ô trống, ⌫, haptic                                                                                                                                                                                                                                             |
| `Screen`                              | SafeArea, padding content, scroll + RefreshControl, animation `screenIn`                                                                                                                                                                                              |

Component theo feature (không vào design-system): `TableTile`, `TableRow`, `DishCard`, `CartBar`, `CartLine`, `OrderCard`, `KitchenTicket`, `KitchenColumn`, `BillCard`, `PaymentMethodCard`, `StaffRow`, `DishAdminCard`, `TableAdminCard`, `RoleCard`.

---

## 5. Feature, entity và API

Backend **chưa có** → toàn bộ chạy bằng MSW mock (`USE_MOCK_API=true`), dữ liệu mẫu lấy từ prototype. Tiền: VND số nguyên. Thời gian: ISO 8601 (prototype dùng `waited` phút → thay bằng `createdAt`, tính phút ở client).

| Feature                                   | Entity                                                                                                                                                                                                                                           | Endpoint                                                                                                                                                    |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `auth`                                    | `Session {accessToken, refreshToken, expiresAt}`, `User {id, name, role, shift, initials}`, `Role = waiter\|chef\|manager`                                                                                                                       | `POST /auth/pin-login {role, pin}` · `POST /auth/refresh {refreshToken}` · `POST /auth/logout` · `GET /me`                                                  |
| `tables`                                  | `Table {id, name, seats, zone, status: free\|serving\|billing, openOrders}`, `Zone = indoor\|outdoor\|vip`                                                                                                                                       | `GET /tables` · `POST /tables` · `PATCH /tables/:id` · `DELETE /tables/:id` · `POST /tables/:id/request-bill`                                               |
| `menu`                                    | `Category {id, nameVi, nameEn}`, `Dish {id, nameVi, nameEn, price, categoryId, inStock, imageUrl?}`                                                                                                                                              | `GET /categories` · `GET /dishes?categoryId&page&limit` · `POST /dishes` · `PATCH /dishes/:id` · `DELETE /dishes/:id` · `PATCH /dishes/:id/stock {inStock}` |
| `ordering`                                | `Cart {tableId, lines[{dishId, qty, notes: NoteCode[]}]}` (local, Zustand + MMKV), `NoteCode = notSpicy\|lessIce\|noOnion\|extraVeg\|serveFirst`                                                                                                 | dùng `POST /orders`                                                                                                                                         |
| `orders`                                  | `Order {id, number, tableId, tableName, status: pending\|cooking\|ready\|served, waiterName, createdAt, items[{dishId, nameVi, nameEn, qty, notes[], price}]}`                                                                                   | `GET /orders?status&tableId` · `POST /orders` · `POST /orders/:id/accept` · `POST /orders/:id/complete` · `POST /orders/:id/serve`                          |
| `kitchen`                                 | dùng `Order` + `KitchenSettings {lateThresholdMinutes}`                                                                                                                                                                                          | `GET /orders?status=pending,cooking,ready` · `GET /settings/kitchen`                                                                                        |
| `billing`                                 | `Bill {tableId, lines, subtotal, vat, total, vatRate: 0.08}`, `PaymentMethod = cash\|transfer\|card\|ewallet`, `Receipt {paymentId, invoiceNo, method, total, tableName, paidAt}`                                                                | `GET /tables/:id/bill` · `POST /payments {tableId, method}` · `GET /payments/:id` · `POST /payments/:id/print` · `POST /payments/:id/send`                  |
| `staff`                                   | `Staff {id, name, phone, role, shift: morning\|afternoon\|evening\|fullTime}`                                                                                                                                                                    | `GET /staff?page&limit` · `POST /staff` · `PATCH /staff/:id` · `DELETE /staff/:id`                                                                          |
| `dashboard`                               | `DashboardSummary {revenueToday, revenueDeltaPct, orderCount, avgPerOrder, tablesServing, tablesTotal, tablesBilling, ticketsInKitchen, readyCount}`, `HourlyRevenue[{hour, amount}]`, `TableOccupancy`, `TopDish[{rank, nameVi, nameEn, sold}]` | `GET /dashboard/summary?date` · `GET /dashboard/revenue-by-hour?date` · `GET /dashboard/top-dishes?date&limit`                                              |
| `notifications` (core + feature settings) | `PushDevice {token, platform, expoToken}`, `NotificationPrefs {orderReady, orderCreated, orderLate, payment}`                                                                                                                                    | `POST /devices` · `DELETE /devices/:token` · `GET/PUT /me/notification-prefs`                                                                               |
| `settings` (account)                      | `AppPrefs {lang, theme, tableView}` — local MMKV                                                                                                                                                                                                 | —                                                                                                                                                           |

Realtime: prototype cần "Waiter gửi → Chef thấy ngay". Template dùng **polling** (`refetchInterval` 10s cho orders/queue khi màn đang focus) + **push** để invalidate; đặt sau interface `RealtimeChannel` để sau thay WebSocket mà không sửa presentation (ghi vào DECISIONS.md).

---

## 6. Giả định và chỗ thiếu

| #   | Chỗ thiếu / mơ hồ                                        | Giả định                                                                                                                                                                      |
| --- | -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G1  | Thiết kế chỉ có dark                                     | Dark mặc định = đúng thiết kế; light suy ra (§3.3); cho chọn Hệ thống / Tối / Sáng                                                                                            |
| G2  | PIN không được validate trong prototype                  | `POST /auth/pin-login {role, pin}`; mock: mỗi nhân viên có PIN, PIN mặc định mock `1234` (waiter Linh), `2345` (chef Đức), `3456` (manager Hà); sai 5 lần → khoá 30s (mock)   |
| G3  | Không có đăng xuất / cài đặt trong app                   | Thêm sheet Tài khoản (X1) mở từ avatar                                                                                                                                        |
| G4  | Bàn chuyển sang `billing` khi nào?                       | Thêm action "Yêu cầu tính tiền" (long-press bàn serving ở W1, và tự chuyển khi waiter mở W4 cho bàn đó)                                                                       |
| G5  | Tab "Gọi món" khi chưa chọn bàn (prototype mặc định B04) | Nhớ bàn gần nhất trong store; nếu chưa có → EmptyState "Chọn bàn để gọi món"                                                                                                  |
| G6  | Tab "Đã xong" của bếp                                    | Danh sách đơn ready (§1.3)                                                                                                                                                    |
| G7  | Xoá có "Hoàn tác 10 giây"                                | Toast có nút Hoàn tác; xoá optimistic khỏi UI, chỉ gọi `DELETE` sau 10s nếu không hoàn tác                                                                                    |
| G8  | Ảnh món là placeholder "ẢNH"                             | `imageUrl` tuỳ chọn, hiển thị bằng expo-image, fallback placeholder như thiết kế; form chưa có upload ảnh (ngoài phạm vi)                                                     |
| G9  | Ngưỡng trễ là prop prototype (5–40')                     | Đọc từ `GET /settings/kitchen` (mặc định 15); chưa có UI sửa                                                                                                                  |
| G10 | Thời gian chờ đơn                                        | Tính từ `createdAt`, cập nhật mỗi 60s thực                                                                                                                                    |
| G11 | Số hoá đơn `HD74xx`, số đơn `#10xx`                      | Do backend sinh; mock tăng dần                                                                                                                                                |
| G12 | Dashboard số liệu tĩnh (▲12%, biểu đồ)                   | Mock trả dữ liệu như prototype, tính lại revenue/orderCount khi có thanh toán trong phiên mock                                                                                |
| G13 | "In hóa đơn", "Gửi Zalo/email"                           | Gọi endpoint mock → toast; chưa tích hợp máy in / Zalo thật                                                                                                                   |
| G14 | Waiter thấy đơn của ai?                                  | Mock trả mọi đơn chưa served; có tham số `waiterId` sẵn cho backend thật                                                                                                      |
| G15 | Tên món song ngữ, ghi chú                                | Lưu mã ghi chú (`NoteCode`) thay vì chuỗi tiếng Việt; dịch ở client                                                                                                           |
| G16 | Thông báo                                                | Không có màn danh sách thông báo → chỉ làm quyền / token / điều hướng / cài đặt (X2, X3)                                                                                      |
| G17 | Chế độ thiết bị                                          | Theo kích thước màn (breakpoint 768), không có nút Phone/Tablet như khung prototype                                                                                           |
| G18 | Tablet xoay                                              | Hỗ trợ cả dọc và ngang trên tablet; phone khoá dọc                                                                                                                            |
| G19 | Phân trang                                               | API danh sách quản trị có `page/limit`; UI dùng infinite scroll (dữ liệu mẫu nhỏ nên ít khi thấy trang 2)                                                                     |
| G20 | Màn Món ăn (M3) không có chip "Tất cả" trong prototype   | Mở ở danh mục đầu tiên; nếu danh mục đang chọn bị xoá thì quay về danh mục đầu. Số món / số hết hàng ở tiêu đề lấy từ `total` của `GET /dishes?limit=1` (và `&inStock=false`) |
| G21 | Quản lý tự xoá tài khoản của mình                        | Không có nút Xoá ở dòng của chính mình (gắn nhãn "Bạn"); use case và mock đều từ chối (`SELF_DELETE`, 409)                                                                    |
| G22 | Ca "Toàn thời gian" không có trong chip form nhân sự     | Form chỉ có Sáng / Chiều / Tối như thiết kế; nhân viên đang là `fullTime` thì thêm chip đó khi sửa để không mất giá trị                                                       |
| G23 | Xoá bàn đang phục vụ                                     | Chỉ xoá được bàn trống: bàn khác báo lỗi bằng toast, không gửi request; backend cũng chặn (`TABLE_BUSY`)                                                                      |
| G24 | Form sửa mở từ deep link                                 | Form lấy entity từ cache danh sách, không có thì gọi `GET /x/:id` (staff, món); bàn đọc từ danh sách. Không tìm thấy → thông báo + nút Đóng                                   |
| G25 | Tài khoản (X1) không có API                              | Feature `account` chỉ có presentation: đọc phiên, đổi ngôn ngữ / theme (lưu local), đăng xuất qua `@/features/auth` (`useSignOut`)                                            |
| G26 | Lưới `repeat(auto-fill/auto-fit, minmax())` của thiết kế | `AutoGrid` (design-system) đo chiều rộng để chia cột; danh sách dài dùng FlashList `numColumns`                                                                               |

---

## 7. Tiến độ

Feature `orders` gộp gọi món + giỏ (W2, W2a), trạng thái đơn của phục vụ (W3) và bếp (C1, C2) vì dùng chung entity `Order` và cùng các mutation chuyển trạng thái (thay cho 3 feature ordering / orders / kitchen dự kiến ở Phase 0).

| Feature       | Màn                 | Domain | Data | Presentation | Test |
| ------------- | ------------------- | ------ | ---- | ------------ | ---- |
| auth          | A1, A2              | ✅     | ✅   | ✅           | ✅   |
| tables        | W1, M4, M5 (bàn)    | ✅     | ✅   | ✅           | ✅   |
| menu          | M3, M5 (món)        | ✅     | ✅   | ✅           | ✅   |
| orders        | W2, W2a, W3, C1, C2 | ☐      | ☐    | ☐            | ☐    |
| billing       | W4, W5              | ☐      | ☐    | ☐            | ☐    |
| staff         | M2, M5 (nhân sự)    | ✅     | ✅   | ✅           | ✅   |
| dashboard     | M1                  | ✅     | ✅   | ✅           | ✅   |
| notifications | X2, X3              | ✅     | ✅   | ✅           | ✅   |
| account       | X1                  | —      | —    | ✅           | ✅   |
