# Kế hoạch: nhóm Telegram và nhắc việc Cửa hàng trưởng

> Người dùng duyệt ngày 20/12/2026.
> Làm lần lượt từng giai đoạn, xong giai đoạn nào đánh dấu `[x]` giai đoạn đó. Mỗi giai đoạn chạy được độc lập, dừng giữa chừng không làm hỏng phần đang có.

## 1. Đã chốt

| Nhóm | Thành viên | Bot gửi | Làm gì tiếp |
|---|---|---|---|
| **KSVH Phân công** | Trưởng nhóm, Chuyên viên | 07:30: ai kiểm tra nhà hàng nào hôm nay, phiếu trễ hạn | Chuyên viên vào app nhận việc; Trưởng nhóm nhắc phiếu trễ |
| **KSVH Phê duyệt** | Trưởng nhóm, Quản lý KSVH | Ngay khi có: kế hoạch chờ duyệt, khiếu nại mới, khiếu nại cần họp | Vào app duyệt, mời thẩm định, kết luận |
| **KSVH Khắc phục** | OBM, Quản lý KSVH | 08:00: nhà hàng có lỗi quá hạn, lỗi đến hạn ngày mai. Lỗi M4 báo ngay | OBM nhắc Cửa hàng trưởng nhà hàng mình |

- **Cửa hàng trưởng:** chỉ nhận tin riêng, không vào nhóm nào, không lập nhóm theo nhà hàng.
- **Ban Giám đốc:** không dùng Telegram. Vẫn nhận lỗi M4 trong app và email như hiện nay.
- **Nhắc phản hồi biên bản:** quá 24h chưa xác nhận hoặc khiếu nại thì nhắc mỗi sáng 08:00 cho tới khi phản hồi. Chỉ nhắc, không tự xác nhận thay.
- **Tin quá hạn:** gửi lúc 08:00 thay vì 00:05. Việc tính +1 lần vi phạm vẫn chạy lúc 00:05.
- Telegram chỉ để báo tin. Mọi thao tác duyệt, xác nhận, khiếu nại làm trong app.
- Tin ngắn, không kèm ảnh bằng chứng. Không gửi kiểm tra đột xuất vào nhóm có OBM trước khi biên bản được nộp.
- Không có việc thì không gửi tin.

## 2. Đang có sẵn

- Tin riêng qua Telegram: `backend/.../notification/telegram/*`, bảng `telegram_links`, `telegram_link_codes`. Hiện chỉ đọc tin từ chat riêng.
- Gửi lại khi lỗi: bảng `notification_dispatches`, việc chạy mỗi 5 phút, tối đa 3 lần (`NotificationDispatchService`).
- Việc chạy theo giờ trong `inspection/service`: `FindingOverdueJob` 00:05, `DailyScheduleReminderJob` 07:30, `FindingReminderJob` 08:00.
- Sự kiện có sẵn: `PlanSubmittedEvent`, `FindingAppealedEvent`, `AppealMeetingRequiredEvent`, `FindingM4AlertEvent`.

## 3. Các giai đoạn

### [x] Giai đoạn 1: nhắc Cửa hàng trưởng, dời tin quá hạn (không cần bot)

1. Migration mới (giờ đặt sau `V20261220_1200`): thêm `FINDING_RESPONSE_REMINDER` vào ràng buộc `chk_notifications_type`. Thêm loại này vào enum `NotificationType`, kiểu và biểu tượng ở frontend.
2. Dời tin quá hạn:
   - `FindingRemediationService.markOverdueFindings` giữ nguyên phần tính, bỏ phát `FindingOverdueEvent`.
   - 08:00 đọc `finding_events` có `action = OVERDUE` tạo trong ngày (giờ Việt Nam) rồi phát `FindingOverdueEvent`.
   - **Lưu ý:** job 00:05 đã đặt lại hạn mới, nên 08:00 không thể tìm lỗi quá hạn bằng `deadline_date < hôm nay`.
3. Nhắc phản hồi: lỗi còn `OPEN`, biên bản nộp quá 24h. Gộp **một tin cho mỗi nhà hàng**, gửi Cửa hàng trưởng, mở thẳng `/qc?tab=findings`.

Test: đủ và chưa đủ 24h; đã xác nhận hoặc khiếu nại thì hết nhắc; nhà hàng chưa có Cửa hàng trưởng; nhiều lỗi chỉ ra một tin; 00:05 không gửi tin, 08:00 gửi đúng một lần.

### [x] Giai đoạn 2: kết nối nhóm

1. Bảng mới `telegram_groups`: `purpose` (khoá chính: `ASSIGNMENT` / `APPROVAL` / `REMEDIATION`, có CHECK), `chat_id` (duy nhất, cho phép trống), `title`, `code_hash`, `code_expires_at`, `linked_by`, `linked_at`, `last_success_at`.
2. `notification_dispatches.user_id` cho phép trống, vì tin nhóm không thuộc về người nào. Sửa entity tương ứng.
3. Client Telegram đọc thêm tin từ nhóm: loại chat, tên nhóm, `migrate_to_chat_id`. Tin riêng giữ nguyên cách chạy.
4. Kết nối bằng liên kết `https://t.me/<bot>?startgroup=<mã>`. Mã dùng một lần, hết hạn sau 10 phút, DB chỉ lưu SHA-256. Bot nhận `/start@<bot> <mã>` trong nhóm rồi trả lời đã kết nối nhóm nào.
5. Trong nhóm, bot bỏ qua mọi tin khác, kể cả `/stop`, để thành viên không tự ngắt được. Ngắt kết nối ở trang quản trị.
6. Nhóm được Telegram nâng cấp thì cập nhật `chat_id` mới. Bot bị xoá khỏi nhóm (403) thì tự ngắt và hiện rõ ở trang quản trị.
7. API `/api/v1/notifications/telegram/groups`: xem danh sách, tạo mã, ngắt kết nối, gửi thử. Bảo vệ bằng `PermissionCodes.SYSTEM_CONFIG`; kiểm tra lại vai trò nào đang có quyền này trước khi dùng.

Test: thiếu quyền bị 403; mã sai, hết hạn, dùng lại; một nhóm không gắn được hai mục đích; nhóm nâng cấp; bot bị xoá.

### [x] Giai đoạn 3: gửi tin vào nhóm

1. `TelegramGroupNotifier` nhận mục đích, tiêu đề, nội dung, đường dẫn. Lưu vào `notification_dispatches` với kênh `TELEGRAM_GROUP`, gửi **sau khi giao dịch đã lưu xong**. Nhóm chưa kết nối thì bỏ qua. Lỗi Telegram không được làm hỏng thao tác của người dùng.
2. Gửi ngay: kế hoạch chờ duyệt, khiếu nại mới, khiếu nại cần họp, lỗi M4.
3. Bản tổng hợp 07:30 và 08:00: module `inspection` phát sự kiện chứa sẵn dữ liệu, module `notification` soạn tin. Không đọc repository chéo module (`ModularityTest` sẽ báo lỗi).
4. Phiếu trễ hạn là phiếu chưa nộp có ngày dự kiến trước hôm nay, dùng cùng quy ước với `InspectionRepository.findPlannedOn`.
5. Mỗi danh sách tối đa 15 dòng, phần còn lại ghi "và N nhà hàng khác". Chặn ký tự HTML trong tên.

Mẫu tin:

```
Phân công kiểm tra hôm nay · 21/12
6 phiếu cần kiểm tra, 1 phiếu trễ hạn
• Đỗ Ngọc Lan: Yoshinoya SC VivoCity
• Bùi Anh Tuấn: CoCo Ichibanya Thảo Điền

Khiếu nại cần họp
Marukame Udon Bến Thành · <tên tiêu chí>
Ý kiến thẩm định khác nhau, chờ Quản lý KSVH kết luận.

Theo dõi khắc phục lỗi · 21/12
3 nhà hàng, 5 lỗi quá hạn
• Marukame Udon Aeon Mall Bình Tân: 2 lỗi
```

Test: đúng tin vào đúng nhóm; không có việc thì không gửi; giao dịch bị huỷ thì không gửi; gửi lại khi lỗi mạng; danh sách dài; kiểm tra đột xuất chưa nộp không xuất hiện ở nhóm khắc phục.

### [x] Giai đoạn 4: trang quản trị

1. Trang "Nhóm Telegram" trong mục Quản trị hệ thống, route mới trong `features/notifications`.
2. Ba thẻ, mỗi thẻ có tên nhóm, ai nên ở trong, bot gửi gì, trạng thái bằng chữ. Nút chính "Kết nối"; khi đã kết nối là "Gửi thử" và "Ngắt kết nối".
3. Kết nối: hiện mã QR và nút "Mở Telegram", tự cập nhật khi xong, giống `TelegramCard`.
4. Chưa có bot: ghi rõ "Chưa bật bot Telegram" và khoá nút Kết nối.
5. Theo phong cách đã chốt: thẻ kính, xanh `#007aff`, không dùng kiểu chấm kèm trạng thái.
6. Chạy `npm run api:types` sau khi đổi API. Xem ở điện thoại, iPad dọc và ngang, PC.

### [ ] Giai đoạn 5: tài liệu và chạy thật

- [x] Cập nhật `DOMAIN_SPEC.md`, `USER_MANUAL.md` và phần Telegram trong `README.md`.
- [x] Chạy thật trên máy dev (20/12/2026) với bot `@ksvh_qc_bot`: kết nối 3 nhóm, gửi thử, `/stop` trong nhóm không ngắt kết nối.
- [ ] Chưa thử thật: xoá bot khỏi nhóm rồi kết nối lại; bản tổng hợp 07:30 và 08:00; nút mở app trên điện thoại (cần `APP_CLIENT_URL` là địa chỉ điện thoại vào được).

## 4. Việc người dùng cần làm

1. Trong Telegram, nhắn **@BotFather** lệnh `/newbot`, đặt tên **KSVH QC**, tên đăng nhập `ksvh_qc_bot` (bị trùng thì `ksvh_vanhanh_bot`).
2. Điền `TELEGRAM_BOT_TOKEN` và `TELEGRAM_BOT_USERNAME` vào file `.env.telegram` ở thư mục gốc. **Không gửi token vào chat, không commit file này.**
3. Tạo 3 nhóm với đúng tên ở mục 1 và thêm thành viên.
4. Sau giai đoạn 4: vào trang "Nhóm Telegram", bấm Kết nối từng nhóm.
5. Người nghỉ việc hoặc chuyển bộ phận phải được xoá khỏi nhóm bằng tay.

Giai đoạn 1 đến 4 viết và test được khi chưa có bot. Chỉ giai đoạn 5 cần bot thật.

## 5. Kiểm tra sau mỗi giai đoạn

- Backend: `cd backend && ./mvnw -q verify`, chạy trên DB tạm, không chạy trên DB demo.
- Frontend: `cd frontend && npm run typecheck && npm run lint && npx vitest run && npm run build`
- Không bấm nhận việc, check-in, nộp phiếu, xác nhận hay khiếu nại trên dữ liệu demo.
- Chỉ commit khi người dùng yêu cầu. Lúc viết kế hoạch, nhánh `feat/qc-acceptance-apple-ui` còn nhiều thay đổi chưa commit từ các việc trước.
