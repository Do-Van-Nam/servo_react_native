# Handoff: Servo — Restaurant OS (Waiter / Chef / Manager)

## Overview
Servo là ứng dụng vận hành nhà hàng 3 vai trò, chạy trên điện thoại (Waiter) và tablet (Chef, Manager):
- **Waiter (Phục vụ)**: xem sơ đồ bàn → gọi món tại bàn → gửi bếp → theo dõi trạng thái đơn → mang món ra → thanh toán.
- **Chef (Bếp)**: hàng đợi đơn 3 cột (Chờ nhận / Đang làm / Sẵn sàng), nhận & hoàn thành đơn, cảnh báo đơn trễ.
- **Manager (Quản lý)**: dashboard doanh thu, CRUD nhân sự, món ăn, bàn.

Song ngữ VI/EN, chuyển tức thì toàn bộ text, tên món, định dạng tiền.

## About the Design Files
File trong bundle là **design reference dựng bằng HTML** — prototype thể hiện giao diện và hành vi mong muốn, **không phải code production để copy**. Nhiệm vụ: **tái tạo thiết kế trong môi trường codebase đích** (React, React Native, Flutter, SwiftUI…) theo pattern sẵn có. Nếu chưa có codebase, đề xuất: **React Native (Expo) + TypeScript** (một codebase cho phone + tablet), state bằng Zustand/Redux, realtime đơn bếp qua WebSocket/Supabase Realtime, i18n bằng i18next.

`Servo.dc.html` mở trực tiếp trong trình duyệt (cần `support.js` cùng thư mục). Toàn bộ logic nằm trong `<script data-dc-script>` cuối file (class `Component`): dữ liệu mẫu, state, handlers, chuỗi dịch — đọc phần này để hiểu đầy đủ hành vi.

## Fidelity
**High-fidelity.** Màu, typography, spacing, radius, tương tác là bản cuối. Tái tạo pixel-perfect bằng thư viện của codebase.

## Layout chung
- **Phone**: 390×844, radius khung 38px. Cột dọc: Top bar → Content (scroll) → Bottom tab bar.
- **Tablet**: 1024×768, radius 22px. Hàng ngang: Sidebar 216px → (Top bar → Content).
- Waiter mặc định phone; Chef & Manager mặc định tablet (cả 3 phải responsive cả 2).
- Nền app `#000`, chữ `#fff`. Font hệ thống: `-apple-system, "SF Pro Text", Helvetica, Arial`.

### Top bar
padding 16/18/12, border-bottom 1px `#1C1C1E`. Trái: nút back tròn 36px `#2C2C2E` (chỉ ở màn Gọi món & Biên nhận). Giữa: title 20px/700, letter-spacing -0.01em; subtitle 12px `#636366`. Phải: segmented VI/EN (track `#1C1C1E` pill padding 3px; item 6×11px 12px/700; active nền `#fff` chữ `#000`, inactive trong suốt chữ `#98989F`) + avatar 34px tròn `#8FA3F3` chữ đen initials 12px/800.

### Bottom tab bar (phone)
Nền `#000`, border-top 1px `#1C1C1E`, padding 8/6/12. Mỗi tab flex:1, icon 28px + label 12px/600. Active `#fff`, inactive `#98989F`. Badge: pill 20px `#34C759` chữ đen 11px/800, top 2 right 16, pulse animation.

### Sidebar (tablet)
216px, nền `#0E0E10`, border-right `#1C1C1E`, padding 20/14. Logo "Servo" 20px/800 + role 12px `#636366`. Item: padding 13×14, radius 14, icon 22px + label 15px/600; active nền `#232A5C`; hover `#1C1C1E`. Badge 22px `#34C759`. Đáy: thẻ user (`#1C1C1E`, radius 14) avatar 34px + tên 13px/600 + ca 11px.

### Tabs theo role
- Waiter: Bàn (grid) · Gọi món (plus) · Đơn (clock, badge = số đơn ready) · Hóa đơn (receipt)
- Chef: Hàng đợi (flame, badge = số pending) · Đã xong (check, badge = ready)
- Manager: Tổng quan (chart) · Nhân sự (users) · Món ăn (plate) · Bàn (grid)

## Screens

### 1. Chọn vai trò (Login)
Nền `radial-gradient(120% 80% at 50% 0%, #232A5C 0%, #000 70%)`, padding 36/28, nội dung căn giữa max-width 520. Toggle VI/EN góc phải trên (22px). "Servo" 34px/800, subtitle 16px `#98989F` "Chọn vai trò để đăng nhập".
Role card: `#1C1C1E`, border 1px `#2C2C2E`, radius 20, padding 18×20, gap 16; tile 52px radius 16 (WT `#3D4A99`, CF `#8A6D00`, MG `#5B4B9E`) chữ 18px/800; title 18px/700, desc 13px `#98989F`; chevron "›". Hover `#2C2C2E`.

### 2. Nhập PIN
max-width 360 căn giữa. Tile role 64px radius 20. 4 chấm 16px (border 1.5px `#48484A`, filled `#fff`). Bàn phím 3 cột gap 12, phím cao 64 radius 20 `#1C1C1E` 22px/600; ô trống ở vị trí 10, "⌫" ở 12. Đủ 4 số → sau 160ms đăng nhập (prototype không validate PIN — production cần xác thực). Link "← Chọn vai trò khác".

### 3. Waiter — Sơ đồ bàn
- Segmented "Sơ đồ bàn / Danh sách" (track `#2C2C2E`, item padding 11, 15px/600, active `#3D4A99`).
- Legend: chấm 10px + "Trống · n" 12px.
- **Map view**: nhóm theo khu (label 13px/600 uppercase, ls 0.06em, `#98989F`); grid `repeat(auto-fill, minmax(104px,1fr))` gap 10; ô vuông 1:1 radius 18 padding 12, border 1.5px; tên bàn 20px/800, chấm trạng thái, status 12px/600 + meta 11px.
- **List view**: hàng `#1C1C1E` radius 16 padding 14×16; tile 44px radius 14; status chip pill.
- Trạng thái bàn:
  - free: text `#34C759`, bg `#0F2417`, border `#1E5232`, chip `#12301D`
  - serving: `#FF9F0A`, `#2A1E05`, `#5C4310`, `#33240A`
  - billing: `#FF4D8D`, `#2A0F1B`, `#5C2440`, `#331222`
- Tap bàn → Gọi món cho bàn đó (giỏ reset).

### 4. Waiter — Gọi món
- Chips danh mục scroll ngang (padding 11×18, 15px/600, active `#3D4A99`/trắng, inactive `#2C2C2E`/`#98989F`). Danh mục: Khai vị, Món chính, Lẩu & Nướng, Đồ uống, Tráng miệng.
- Grid món `repeat(auto-fill, minmax(280px,1fr))` gap 10. Card `#1C1C1E` radius 18 padding 12×14: ảnh 56px radius 14 (placeholder "ẢNH"), tên 16px/600, tên ngôn ngữ phụ 12px `#636366`, giá 15px/700; nút 48px radius 16: `＋` (`#3D4A99`) → số lượng (`#34C759` chữ `#08240F`) khi đã trong giỏ → `✕` xám khi hết hàng (tap hiện toast "Món tạm hết").
- **Cart bar** nổi (khi giỏ > 0): left/right 14, bottom 104 (phone) / 20 (tablet), `#3D4A99` radius 22 padding 16×18; badge số lượng 34px `rgba(255,255,255,.18)`; "Xem giỏ order" + "Bàn X · kiểm tra trước khi gửi bếp" (`#C9CFF3`); tổng 17px/800.
- **Cart sheet** (bottom sheet): overlay `rgba(0,0,0,.6)`, sheet `#1C1C1E` radius 28 top, grabber 40×4 `#48484A`, max-height 82%. Mỗi dòng `#2C2C2E` radius 18: tên, giá·ghi chú, nút −/＋ 42px radius 14 (`#3A3A3C` / `#3D4A99`). Chips ghi chú toggle: Không cay, Ít đá, Không hành, Thêm rau, Mang ra trước (active `#8A6D00`). Tạm tính 26px/800. Nút "Gửi bếp" pill padding 18 trắng (disabled `#5A5A5C`/`#8E8E93`).
- Gửi bếp → tạo đơn `#seq` status pending, bàn → serving, chuyển màn Đơn, toast "Đã gửi bếp · #1049".

### 5. Waiter — Trạng thái đơn
Card `#1C1C1E` radius 20 padding 16, border 1.5px theo trạng thái. Header: "Bàn B02" 18px/800, "#1042 · 14 phút" 12px, chip trạng thái. Dòng món "2×" + tên; ghi chú 12px `#FF9F0A` "Ghi chú: …". Đơn **ready** có nút "Đã mang ra bàn" (`#34C759`, chữ `#08240F`, pulse) → status served, ẩn khỏi danh sách.

Trạng thái đơn: pending (Đang chờ, `#98989F`), cooking (Đang làm, `#FF9F0A`), ready (Sẵn sàng mang ra, `#34C759`), served.

### 6. Waiter — Hóa đơn / Thanh toán
max-width 560. Chips chọn bàn không trống. Card hóa đơn `#1C1C1E` radius 22 padding 18: dòng "q× tên … tiền"; divider `#3A3A3C`; Tạm tính, VAT 8%, Tổng cộng 28px/800. Phương thức (grid `auto-fit minmax(150px,1fr)`): Tiền mặt, Chuyển khoản/QR (VietQR), Thẻ (POS), Momo/ZaloPay — selected nền `#232A5C` border `#4A58B5`. Nút "Xác nhận thu {tổng}" (disabled khi chưa chọn).
Xác nhận → bàn về free, xóa đơn của bàn, cộng doanh thu, sang Biên nhận.

### 7. Biên nhận
Căn giữa max-width 420. Tick 76px `#34C759`. "Thanh toán thành công" 24px/700. Card: Số hóa đơn (HD74xx), Phương thức, Đã thu 24px/800. 3 nút pill: In hóa đơn (trắng), Gửi hóa đơn qua Zalo/email (`#2C2C2E`), Về sơ đồ bàn (viền `#48484A`).

### 8. Chef — Hàng đợi bếp
- Tablet: 3 cột grid `auto-fit minmax(240px,1fr)` gap 14. Phone: segmented filter 1 cột.
- Header cột: chấm màu + tên 14px/700 + count.
- Ticket `#1C1C1E` radius 20 padding 14: tile bàn 44px; "#1043" 15px/700; "4 phút · PV Khoa" 12px (đỏ `#FF6259` khi ≥ ngưỡng); badge "TRỄ" `#FF6259` chữ `#1A1A1A`. Món: "2×" 16px/800 + tên 15px/600; ghi chú pill `#8A6D00`.
- Nút: pending "Nhận đơn" (trắng) → cooking "Hoàn thành" (`#FF9F0A` chữ `#2A1E05`) → ready "Đã báo phục vụ" (`#12301D`/`#34C759`, không còn action).
- Sắp xếp: chờ lâu nhất lên đầu. Cột rỗng: khung dashed `#2C2C2E` "Không có đơn".
- **Ngưỡng trễ** cấu hình được (mặc định 15 phút). Thời gian chờ tăng mỗi phút thực (prototype: tick 20s).

### 9. Manager — Tổng quan
- 4 stat card (grid `auto-fit minmax(200px,1fr)`): Doanh thu hôm nay, Số đơn (+TB/đơn), Bàn đang phục vụ, Đơn trong bếp. Label 12px/600 uppercase, giá trị 28px/800, delta 12px màu ngữ nghĩa.
- Biểu đồ "Doanh thu theo giờ" 11h–18h, cột cao 150px, radius 8/8/4/4, `#3D4A99`, cột cao nhất `#4A58B5`.
- "Tình trạng bàn": progress bar 8px theo trạng thái + % đang dùng; Top món (rank tile 24px).

### 10. Manager — Nhân sự / Món ăn / Bàn (CRUD)
- Nút "＋ Thêm …" pill trắng padding 13×20 15px/700.
- Nhân sự: hàng avatar 44px (màu theo role) + tên + "SĐT · Ca"; chip role (waiter `#232A5C`/`#B3C0FF`, chef `#332800`/`#F0D264`, manager `#2A2352`/`#C4B8FF`); Sửa (`#2C2C2E`), Xóa (`#3A2020`/`#FF6259`).
- Món ăn: lọc theo danh mục; card có toggle Còn hàng (`#12301D`/`#34C759`) / Hết hàng (`#3A2020`/`#FF6259`), Sửa, Xóa.
- Bàn: grid `minmax(240px,1fr)`; tên 22px/800, khu, sức chứa.
- **Form sheet** (bottom sheet max-width 520): label 13px uppercase; input `#2C2C2E` border 1.5px `#3A3A3C` radius 16 padding 16 16px; choice chips. Hủy (flex 1, viền) / Lưu (flex 2, trắng).
  - Món: Tên VI, Tên EN, Giá, Danh mục, Trạng thái
  - Nhân sự: Họ tên, SĐT, Phân quyền, Ca làm
  - Bàn: Số bàn, Sức chứa, Khu vực (Trong nhà / Ngoài trời / Phòng VIP)
- Xóa hiện toast "Có thể hoàn tác trong 10 giây" — production cần implement undo thật (hoặc confirm).

## Interactions & Behavior
- **Toast**: bottom 112 (phone) / 24 (tablet), `#0E2416` border 1.5px `#34C759` radius 20, icon tick 32px; tự ẩn sau 3.4s; anim `svToast` 320ms `cubic-bezier(.2,.8,.2,1)` (translateY 24 + scale .96 → none).
- **Màn vào**: `svIn` 280ms ease (opacity 0, translateY 10 → none).
- **Bottom sheet**: `svSheet` 300ms `cubic-bezier(.2,.8,.2,1)` từ translateY(100%). Tap overlay để đóng.
- **Pulse** (badge, nút "Đã mang ra"): box-shadow `0 0 0 0 → 0 0 0 8px rgba(52,199,89,…)` 1.8s infinite.
- Progress/chart: transition width/height 0.4s ease.
- Hit target tối thiểu 44px (nút món 48, phím PIN 64).
- **Luồng realtime cần backend**: Waiter gửi đơn → Chef nhận ngay; Chef "Hoàn thành" → push notification + badge cho waiter phụ trách bàn; thanh toán → cập nhật dashboard Manager.

## State Management
- `session`: role (`waiter|chef|manager`), user, lang (`vi|en`, nên persist)
- `tables[]`: {id, name, seats, zone, status: free|serving|billing}
- `menu[]`: {id, name (vi), en, price (VND int), cat, stock: bool}
- `orders[]`: {id, tableId, status: pending|cooking|ready|served, waiter, createdAt (prototype dùng `waited` phút), items[{name, en, qty, note, price}]}
- `staff[]`: {id, name, role, phone, shift}
- `cart` (local waiter): {tableId, lines[{dishId, qty, notes[]}]}
- UI: screen, tableView (map|list), category, chefFilter, payMethod, sheet {type, data, isNew}, toast
- Chuyển trạng thái: bàn free → serving (gửi đơn) → billing (yêu cầu tính tiền) → free (thanh toán). Đơn pending → cooking → ready → served.
- Tiền: VI `185.000đ` (vi-VN), EN `185,000 ₫` (en-US). VAT 8%.

## Design Tokens
Colors:
- Nền: app `#000`, page `#08080A`, sidebar `#0E0E10`
- Surface: s1 `#1C1C1E`, s2 `#2C2C2E`, s3 `#3A3A3C`, border mạnh `#48484A`
- Text: primary `#FFFFFF`, secondary `#98989F`, tertiary `#636366`
- Accent: `#3D4A99`, hover/strong `#4A58B5`, soft `#232A5C`, light `#8FA3F3`, lighter `#B3C0FF`, on-accent muted `#C9CFF3`
- Semantic: green `#34C759` (on: `#08240F`), orange `#FF9F0A`, pink `#FF4D8D`, red `#FF6259` (bg `#3A2020`), note/chef gold `#8A6D00`
- Disabled button: `#5A5A5C` / text `#8E8E93`

Typography (font hệ thống SF Pro): 34/800 (brand login), 28/800 (số lớn), 24–22/700 (title sheet), 20/700 (screen title), 18/700, 16–15/600 (body/nút), 14, 13/600 uppercase ls .06em (section label), 12, 11, 10. Tiêu đề lớn letter-spacing -0.01 → -0.02em.

Radius: 999 (pill — mọi nút & chip), 28 (sheet), 22 (card lớn), 20, 18 (card), 16, 14 (tile), 8. Khung device 38 (phone) / 22 (tablet).

Spacing: 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 28. Content padding 16×18.

Shadow: khung `0 30px 80px rgba(0,0,0,.6)`; floating bar `0 16px 40px rgba(0,0,0,.55)`; toast `0 18px 40px rgba(0,0,0,.6)`.

Visual style dựa trên design system "Withings Health App" (dark, pill buttons, surface xám xếp lớp). Nếu codebase có design system riêng, map token tương ứng.

## Assets
- **Icons**: chart, users, clock, plus, check lấy từ icon set của design system (path SVG nằm trong object `ICON` trong file, viewBox crop `20.5 20.5 23 23`, dạng fill). grid, receipt, flame, plate là icon nét tự vẽ (viewBox 24, stroke 1.8, round) — có thể thay bằng icon library của codebase (vd. Lucide: LayoutGrid, Receipt, Flame, CircleDot) cùng độ nét.
- **Ảnh món**: placeholder ("ẢNH") — cần ảnh thật, tỉ lệ 1:1, radius 14.
- Không dùng font tuỳ biến.

## Files
- `Servo.dc.html` — prototype đầy đủ (template + logic + dữ liệu mẫu + chuỗi i18n trong `TXT`, `CATS`, `NOTES`, `ZONES`, `SHIFTS`, `PAYS`, `ROLES`).
- `support.js` — runtime để mở prototype trong trình duyệt (không cần port).
