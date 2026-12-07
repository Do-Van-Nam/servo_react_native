# Thông báo (push + local)

Tài liệu cho dev backend và dev mobile: hợp đồng payload, luồng xử lý trong app, cấu hình FCM / APNs và cách test.

## 1. Kiến trúc

```
OS (FCM / APNs / local)
  └─ NotificationPlatform           core/notifications/platform.ts (interface)
       ├─ expo-platform.ts          expo-notifications (app thật)
       └─ fake-platform.ts          test / môi trường không có native
  └─ NotificationService            core/notifications/notification-service.ts
       ├─ parse payload (zod)       payload.ts
       ├─ dedupe tap                handled-ids.ts (MMKV, 50 id gần nhất)
       ├─ route theo type + role    routeForPayload → navigation.open (core/navigation)
       ├─ invalidate query          staleRootsForPayload → queryClient.invalidateQueries
       ├─ đăng ký device token      device-registrar.ts → POST /devices, DELETE /devices/:token
       └─ primer, badge, nhắc local
  └─ useNotificationLifecycle       mount 1 lần ở src/app/_layout.tsx
```

- Service nằm trong `Infrastructure` (`useInfra().notifications`), tạo trong `core/notifications/create-app-notification-service.ts`.
- Feature `features/notifications` chỉ lo **tuỳ chọn theo loại** (`GET/PUT /me/notification-prefs`) và 2 màn: giải thích quyền (`/notifications/permission`) và cài đặt (`/notifications/settings`).

## 2. Hợp đồng payload

Mọi push gửi `data` dạng phẳng (FCM chỉ cho phép string — id số được chấp nhận và chuyển thành string). Schema: `NotificationPayloadSchema` (`core/notifications/payload.ts`).

| `type`                | Trường bắt buộc      | Người nhận            | Mở màn                                                                 | Foreground           | Làm mới cache                       |
| --------------------- | -------------------- | --------------------- | ---------------------------------------------------------------------- | -------------------- | ----------------------------------- |
| `order.ready`         | `orderId`, `tableId` | Phục vụ phụ trách bàn | `/waiter/orders?highlight=<orderId>`                                   | toast trong app      | orders, kitchen, tables, dashboard  |
| `order.created`       | `orderId`, `tableId` | Bếp                   | `/chef/queue?highlight=<orderId>`                                      | toast trong app      | orders, kitchen, tables, dashboard  |
| `order.late`          | `orderId`            | Bếp, Quản lý          | Bếp: `/chef/queue?highlight=<orderId>` · Quản lý: `/manager/dashboard` | banner hệ thống      | orders, kitchen, tables, dashboard  |
| `table.billRequested` | `tableId`            | Phục vụ               | `/waiter/bill?tableId=<tableId>`                                       | banner hệ thống      | tables                              |
| `payment.completed`   | `paymentId`          | Quản lý               | `/manager/dashboard`                                                   | banner hệ thống      | payments, tables, orders, dashboard |
| `reminder.table`      | `tableId`            | (local, phục vụ)      | `/waiter/orders`                                                       | banner hệ thống      | —                                   |
| sai schema / lạ       | —                    | —                     | màn chính của role (hoặc `/` nếu chưa đăng nhập)                       | không hiển thị toast | —                                   |

Ví dụ gửi qua Expo Push API:

```json
{
  "to": "ExponentPushToken[xxxxxxxx]",
  "title": "Bàn B02 · Món đã sẵn sàng",
  "body": "#1049 · Bò lúc lắc ×2",
  "channelId": "orders",
  "categoryId": "order",
  "priority": "high",
  "data": { "type": "order.ready", "orderId": "o1049", "tableId": "t2" }
}
```

Qua FCM HTTP v1 trực tiếp: `message.data` như trên, `message.android.notification.channel_id = "orders"`; APNs: `aps.category = "order"`, các trường `data` đặt ở cấp gốc của payload.

### Kênh Android & category iOS

| Kênh (`channelId`) | Tên hiển thị (theo ngôn ngữ app) | Mức độ      |
| ------------------ | -------------------------------- | ----------- |
| `default`          | Thông báo chung / General        | DEFAULT     |
| `orders`           | Đơn hàng (ưu tiên cao)           | HIGH (rung) |

Category `order` có 2 action: `view` (mở app → màn đích) và `markRead` (không mở app, chỉ đóng thông báo). Tên kênh / action được tạo lại khi đổi ngôn ngữ.

## 3. Luồng trong app

| Tình huống                             | Xử lý                                                                                                                                                                      |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| App đang mở (foreground)               | `setNotificationHandler`: loại "toast trong app" → không hiện banner hệ thống, hiện toast có nút **Xem**; loại khác → banner hệ thống. Luôn invalidate query liên quan.    |
| App nền, bấm thông báo                 | `addNotificationResponseReceivedListener` → dedupe → `navigation.open(route)`.                                                                                             |
| App bị tắt, bấm thông báo (cold start) | `getLastNotificationResponse()` khi khởi động (rồi xoá) → cùng xử lý; lệnh điều hướng được xếp hàng tới khi navigator sẵn sàng. Dedupe theo `id:action` tránh xử lý 2 lần. |
| Chưa đăng nhập / phiên đang khôi phục  | `navigation.open` lưu `pendingRedirect` → login → sau đăng nhập `/` mở đúng màn (nếu role được phép).                                                                      |
| Sai role                               | về màn chính của role + toast "Không có quyền truy cập".                                                                                                                   |
| Đăng nhập xong                         | `syncDevice()` (nếu đã có quyền) → `POST /devices`; token chỉ gửi lại khi đổi. Lần đầu (quyền `undetermined`) → mở màn giải thích quyền **một lần**.                       |
| Token xoay vòng                        | `addPushTokenListener` → đăng ký lại.                                                                                                                                      |
| Đăng xuất                              | `DELETE /devices/:token` (trước khi xoá access token), badge = 0.                                                                                                          |
| Nhắc local                             | `notifications.scheduleTableReminder({ tableId, title, body, afterMinutes })` → kênh `orders`, payload `reminder.table`; huỷ bằng `cancelScheduled(id)`.                   |

Quyền: iOS `provisional` / `ephemeral` được coi là đã cho phép. Android 13+: `POST_NOTIFICATIONS` (khai báo trong `app.config.ts`); khi người dùng chặn hẳn, màn quyền chuyển sang nút **Mở Cài đặt**.

Thông báo data-only khi app bị tắt (background task) **chưa** dùng: mọi push đều có `title/body` để OS hiển thị. Nếu cần xử lý nền, đăng ký `Notifications.registerTaskAsync` + `expo-task-manager` trong `src/bootstrap`.

## 4. Cấu hình (việc bạn cần tự làm)

1. **EAS project**: `eas init` → điền `EAS_PROJECT_ID` (`.env` và EAS env). Có project id thì app lấy **Expo push token**; không có thì lấy device token gốc (FCM / APNs) và gửi `provider: "fcm" | "apns"`.
2. **Android / FCM**: tạo app Android `com.anhbeo.servo` (và `.dev`, `.staging` nếu cần) trên Firebase → tải `google-services.json` → đặt ở gốc dự án hoặc khai báo EAS file env `GOOGLE_SERVICES_JSON`. Upload **FCM V1 service account key** lên EAS (`eas credentials` → Android → Push Notifications).
3. **iOS / APNs**: `eas credentials` → iOS → Push Notifications → tạo hoặc upload **APNs key (.p8)**. Capability Push Notifications + Background Modes (remote-notification) đã được cấu hình qua `app.config.ts`.
4. Build lại dev client sau khi đổi các mục trên (`npm run build:dev`). Push **không** chạy trên iOS Simulator / Android emulator không có Google Play.

## 5. Test

- Unit: `src/core/notifications/__tests__/notification-service.test.ts` (FakeNotificationPlatform: foreground, tap, cold start, dedupe, đăng ký token, primer, nhắc local).
- Màn: `src/features/notifications/presentation/__tests__` (MSW).
- Thủ công trên máy thật: lấy token trong log (`[notifications]`) hoặc từ `POST /devices`, gửi thử bằng <https://expo.dev/notifications> với `data` ở bảng trên; thử 3 trạng thái app (mở / nền / tắt hẳn).
- Deep link tương đương để thử điều hướng: `npx uri-scheme open "servo-dev://waiter/orders?highlight=o1044" --android`.
