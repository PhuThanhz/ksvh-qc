# Đặc tả nghiệp vụ – Phần mềm Kiểm soát Vận hành (KSVH)

> Nguồn: [PM_KIEMSOATVANHANH_CHECK.pdf](PM_KIEMSOATVANHANH_CHECK.pdf) – Ban Giải pháp, 21/10/2026 (18 slide).
> Ký hiệu: **[PDF s.N]** = nội dung có trong slide N; **[ĐỀ XUẤT]** = suy luận kỹ thuật, cần duyệt; **[MỞ Qn]** = chưa rõ, xem §8.
> Số liệu trong PDF (số ngày, khoảng điểm, ngưỡng) là **ví dụ** – phải lưu ở danh mục cấu hình, không viết cứng trong code.

---

## 1. Mục đích & phạm vi
Giúp Phòng KSVH kiểm tra nhà hàng nhanh, chính xác, minh bạch và **theo dõi từng lỗi đến khi khắc phục xong** [PDF s.4].

Đây **không** phải mô hình "chấm checklist → cộng tổng điểm". Mỗi tiêu chí cho kết quả Đạt / Không đạt / N/A. Lỗi được đo bằng **điểm rủi ro = mức ảnh hưởng × tần suất lỗi** [PDF s.14].

Quy mô: 6 nhóm chức năng, 8 vai trò, 70 tiêu chí rủi ro mỗi kỳ, 5 bước xử lý phiếu chấm [PDF s.3].

| # | Nhóm chức năng | Mô tả [PDF s.4] |
|---|---|---|
| 01 | Danh mục | Khai báo nhà hàng, người dùng, tiêu chí dùng chung |
| 02 | Kế hoạch kiểm tra | Lên lịch, giao việc cho Chuyên viên |
| 03 | Chấm điểm | Chấm tại nhà hàng trên điện thoại, chụp ảnh bằng chứng |
| 04 | Xác nhận & khiếu nại | CHT đồng ý lỗi hoặc khiếu nại |
| 05 | Khắc phục lỗi | Theo dõi sửa lỗi đúng hạn và kiểm tra lại |
| 06 | Thông báo, phân quyền | Nhắc việc đúng người; mỗi người chỉ thấy phần việc của mình |

---

## 2. Vai trò [PDF s.6]

| # | Vai trò | Đơn vị | Việc chính | Mã role [ĐỀ XUẤT] |
|---|---|---|---|---|
| 1 | Quản trị hệ thống | Ban Giải pháp | Tạo tài khoản, phân quyền, cấu hình, xem nhật ký | `SYSTEM_ADMIN` |
| 2 | Quản trị nghiệp vụ | Phòng KSVH | Cập nhật tiêu chí, mẫu phiếu, mức rủi ro | `BUSINESS_ADMIN` |
| 3 | Trưởng nhóm KSVH | Phòng KSVH | Lập kế hoạch kiểm tra, phân công Chuyên viên | `KSVH_LEAD` |
| 4 | Quản lý KSVH | Phòng KSVH | Duyệt phân công, xem xét khiếu nại, chủ trì họp thống nhất | `KSVH_MANAGER` |
| 5 | Chuyên viên KSVH | Phòng KSVH | Chấm tiêu chí tại nhà hàng, nghiệm thu khắc phục | `KSVH_INSPECTOR` |
| 6 | Cửa hàng trưởng (CHT) | Nhà hàng | Xác nhận/khiếu nại lỗi; lập và thực hiện khắc phục | `STORE_MANAGER` |
| 7 | OBM | Vận hành | Tham gia xem xét khiếu nại | `OBM` |
| 8 | Ban Giám đốc | Ban Giám đốc | Xem kết quả kiểm tra; **không sửa dữ liệu** | `EXECUTIVE` |

### 2.1 Permission (đã áp dụng – migration `V20261112_1130__ksvh_roles_and_permissions.sql`, `V20261112_1500__user_admin_and_employees.sql`)
Dạng `module:action[:scope]`, khai báo trong `PermissionCodes` + `enum Permission`, gán cho role bằng Flyway. Test `RolePermissionCatalogTests` bắt buộc code và DB khớp nhau.

| Permission | Ý nghĩa | SYS | BIZ | LEAD | MGR | INSP | CHT | OBM | BGĐ |
|---|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| `user:read` | xem người dùng | ✓ | | ✓ | ✓ | | | | |
| `user:manage`, `role:manage` | tạo tài khoản, phân quyền | ✓ | | | | | | | |
| `system:config`, `system:log:read` | cấu hình, nhật ký hệ thống | ✓ | | | | | | | |
| `employee:read` | xem hồ sơ nhân viên | ✓ | | ✓ | ✓ | | | | |
| `employee:manage` | tạo, sửa nhân viên; liên kết tài khoản | ✓ | | | | | | | |
| `organization:read` | xem công ty, nhà hàng | ✓ | ✓ | ✓ | ✓ | ✓ | | | ✓ |
| `organization:manage` | khai báo công ty, nhà hàng | ✓ | | | | | | | |
| `criteria:read` | xem tiêu chí, mẫu phiếu, cấu hình rủi ro | ✓ | ✓ | ✓ | ✓ | ✓ | | | ✓ |
| `criteria:manage` | sửa danh mục 5–9 | | ✓ | | | | | | |
| `plan:read` | xem kế hoạch | | | ✓ | ✓ | | | | |
| `plan:create` | lập, sửa, gửi duyệt kế hoạch; tạo phiếu lẻ / hàng loạt | | | ✓ | | | | | |
| `plan:approve` | duyệt / từ chối kế hoạch | | | | ✓ | | | | |
| `inspection:read:all` | xem mọi phiếu | | ✓ | ✓ | ✓ | | | | ✓ |
| `inspection:read:own` | xem phiếu liên quan (được giao / nhà hàng phụ trách) | | | | | ✓ | ✓ | ✓ | |
| `inspection:perform` | check-in GPS, chấm phiếu được giao | | | | | ✓ | | | |
| `inspection:cancel` | huỷ phiếu (để lập phiếu mới) | | | | ✓ | | | | |
| `finding:respond` | xác nhận / khiếu nại lỗi | | | | | | ✓ | | |
| `finding:review-appeal` | thẩm định khiếu nại được chọn | | | ✓ | ✓ | ✓ | | ✓ | |
| `finding:assign-reviewers` | mời thêm người thẩm định | | | ✓ | ✓ | | | | |
| `finding:conclude-appeal` | chốt kết luận sau họp | | | | ✓ | | | | |
| `finding:remediate` | đánh dấu đã khắc phục (bằng chứng + ghi chú) | | | | | | ✓ | | |
| `finding:verify` | nghiệm thu khắc phục | | | | | ✓ | | | |
| `report:read` | xem dashboard, báo cáo | | ✓ | ✓ | ✓ | | | | ✓ |
| `report:export` | xuất Excel / PDF | | | ✓ | ✓ | | | | ✓ |
| `media:upload` | tải ảnh / video bằng chứng | | | | | ✓ | ✓ | | |

Ghi chú:
- Quản trị trên giao diện (`/admin`, nhóm "Quản trị hệ thống"): xem danh mục permission (chỉ xem – permission định nghĩa trong code), tạo vai trò mới và sửa quyền của vai trò (8 vai trò gốc không xoá / đổi mã; SYSTEM_ADMIN luôn giữ `user:manage`, `role:manage`), quản lý tài khoản, hồ sơ nhân viên. Bảng trên là cấu hình ban đầu.
- Ban Giải pháp nhập dữ liệu tiêu chí ban đầu: gán **thêm** role BUSINESS_ADMIN tạm thời (một user nhiều role), không mở `criteria:manage` cho SYSTEM_ADMIN.
- **Đã chốt 20/12/2026 (thay quyết định 15/12/2026):** Trưởng nhóm KSVH **có** thẩm định khiếu nại. CHT không chọn người thẩm định; hệ thống tự chọn, xem §5.3.
- Chưa chắc chắn, cần xác nhận khi trả lời Q6: ai được huỷ phiếu (hiện chỉ Quản lý).
- Giao diện: có quyền dashboard (`user:read`, `organization:manage`, `criteria:manage`, `plan:read`, `inspection:read:all`, `report:read`) → `/admin`; còn lại → `/qc` (`frontend/src/permissions/areas.ts`).

Phạm vi dữ liệu ("mỗi người chỉ thấy phần việc của mình" [PDF s.4]) kiểm tra trong service: Chuyên viên → phiếu được giao; CHT/OBM → nhà hàng mình phụ trách; người thẩm định → khiếu nại được chọn.

**Đã chốt (20/12/2026) – giữ kín kiểm tra đột xuất:** CHT và OBM không thấy phiếu đột xuất (`SURPRISE`) cho tới khi Chuyên viên bắt đầu chấm, kể cả phiếu bị huỷ trước khi chấm. Áp dụng ở máy chủ cho danh sách, chi tiết, tiêu chí, lịch và file PDF (trả 404 như không tồn tại); gợi ý nơi nên kiểm tra đột xuất không cấp cho người chỉ có `inspection:read:own`. Tải PDF phiếu / biên bản M4 phải qua cùng kiểm tra quyền xem như màn chi tiết, trừ người có `report:read`.

**Đã chốt (20/12/2026) – hồ sơ rủi ro nhà hàng:** ngoài người có `inspection:read:all` / `report:read`, chỉ CHT và OBM phụ trách nhà hàng đó, hoặc Chuyên viên có phiếu chưa huỷ được giao tại đó, mới xem được; người khác nhận 403.

**Màn `/qc` của Cửa hàng trưởng (20/12/2026)**, áp dụng khi có `finding:respond` mà không có `inspection:perform` và `inspection:read:all`:
- **Trang chủ:** lời chào (kèm tên nếu phụ trách một nhà hàng), số lỗi cần phản hồi / cần khắc phục / chờ kết quả, việc cần làm xếp theo hạn, điểm tuân thủ gần nhất, lịch định kỳ sắp tới.
- **Lỗi cần xử lý:** Cần phản hồi (`OPEN`) · Cần khắc phục (`CONFIRMED`, `REMEDIATING`) · Chờ kết quả (`APPEALED`, `APPEAL_MEETING`, `PENDING_VERIFICATION`) · Đã xong (`CLOSED`, `DISMISSED`).
- **Biên bản:** chỉ phiếu đã chấm xong (`AWAITING_ACK` nằm trên, `SUBMITTED`, `COMPLETED`); không hiện tên người chấm trên thẻ.
- **Lịch kiểm tra:** chỉ lịch định kỳ đã duyệt; chỉ mở được biên bản đã chấm xong.

---

## 3. Danh mục cần khai báo [PDF s.8]

| # | Danh mục | Người khai báo | Trường chính |
|---|---|---|---|
| 1 | Công ty | Ban Giải pháp | mã, tên |
| 2 | Nhà hàng / phòng ban | Ban Giải pháp | mã, tên, công ty, **CHT phụ trách, OBM phụ trách, vĩ độ, kinh độ, bán kính GPS (m)**, loại nhà hàng [ĐỀ XUẤT, cần cho mẫu phiếu] |
| 3 | Chức danh và phân quyền | Ban Giải pháp | mã (tự sinh), tên; không gắn vai trò, quyền theo vai trò của tài khoản |
| 4 | Người dùng | Ban Giải pháp | tài khoản, chức danh, nhà hàng / phòng ban |
| 5 | Nhóm tiêu chí & tiêu chí | Phòng KSVH | nhóm, mã, tên, **cách kiểm tra, bằng chứng yêu cầu, mức ảnh hưởng gốc** (70 tiêu chí) |
| 6 | Mẫu phiếu chấm | Phòng KSVH | bộ tiêu chí theo **loại nhà hàng / loại kiểm tra** |
| 7 | Phân loại rủi ro | Phòng KSVH | mức M1–M4, khoảng điểm, **hạn khắc phục (ngày)**, hành động |
| 8 | Cấu hình tần suất | Phòng KSVH | kỳ đếm **1–24 tháng** (PDF gợi ý 3 hoặc 6), **ngày hiệu lực** |
| 9 | Quy tắc nâng mức ảnh hưởng | Phòng KSVH | ngưỡng số lần lỗi, số bậc tăng, mức trần, kỳ hạ lại |

- Ban Giải pháp nhập dữ liệu ban đầu **từ Excel**; sau vận hành Phòng KSVH tự cập nhật danh mục 5–9 [PDF s.8] → cần chức năng import Excel.
- **[ĐỀ XUẤT]** Danh mục 6–9 có **phiên bản / ngày hiệu lực**. Phiếu đã chấm lưu bản sao (snapshot) tiêu chí và mức ảnh hưởng tại thời điểm chấm, để sửa danh mục không làm đổi kết quả cũ.

---

## 4. Quy trình xử lý phiếu chấm [PDF s.7]

```mermaid
flowchart LR
  A[1. Phân công<br/>Trưởng nhóm lập, Quản lý duyệt] --> B[2. Chấm điểm<br/>Chuyên viên, GPS]
  B -->|Không có lỗi| F[6. Hoàn thành<br/>CHT xác nhận đã xem]
  B -->|Có lỗi| C[3. Xác nhận lỗi<br/>CHT]
  C -->|Đồng ý| P[+1 tần suất<br/>tính lại điểm, mức]
  C -->|Khiếu nại| D[4. Xử lý khiếu nại<br/>N người thẩm định]
  D -->|Giữ lỗi| P
  D -->|Bỏ lỗi| F
  P --> E[5. Khắc phục<br/>CHT sửa, CV nghiệm thu]
  E -->|Chưa đạt / quá hạn| P
  E -->|Đạt: đóng lỗi| F
```

### Bước 1 – Phân công & phê duyệt [PDF s.9]
1. Trưởng nhóm lập kế hoạch kiểm tra, gửi phê duyệt.
2. Quản lý KSVH **duyệt** → phần mềm tạo phiếu chấm, thông báo Chuyên viên. Hoặc **từ chối, bắt buộc ghi lý do** → Trưởng nhóm điều chỉnh, gửi lại.
3. Chuyên viên **không được từ chối** phiếu được giao. Đổi người thực hiện = người có quyền **huỷ phiếu và lập phiếu mới** (không sửa người được giao trên phiếu cũ).
- **Đã làm (17/11/2026):**
  - Kế hoạch chứa danh sách phân công (`inspection_plan_assignments`): nhà hàng × chuyên viên × mẫu phiếu × ngày dự kiến. Mỗi nhà hàng tối đa 1 dòng/kế hoạch.
  - **Đã đổi (20/11/2026, theo yêu cầu người dùng):** kế hoạch **chỉ giao hạn hoàn thành** (`end_date`); không nhập ngày bắt đầu (server đặt `start_date` = ngày tạo) và không còn ngày kiểm tra từng nhà hàng — chuyên viên tự sắp lịch, miễn xong trước hạn. `scheduled_date` cho phép trống (kế hoạch cũ giữ ngày đã nhập). Mã kế hoạch `KH-<yyyyMM của hạn>`, mã phiếu `PER/DX-<yyMM của hạn>-…`; ghi chú phiếu ghi hạn hoàn thành. Hệ quả: không còn cảnh báo trùng lịch theo ngày. Migration `V20261120_1900__plan_deadline_only.sql`.
  - Kế hoạch đột xuất có thể tick riêng từng tiêu chí trong chuyên đề (`inspection_plan_assignment_criteria`, `V20261120_1500`); rỗng = toàn bộ tiêu chí của chuyên đề.
  - Quản lý duyệt kế hoạch (`POST /inspection-plans/{id}/approve`) → server tự sinh phiếu định kỳ cho từng dòng (`InspectionStatus.ASSIGNED`, mã `PER-<yyMM>-<mã NH>-<stt>`, đủ tiêu chí của mẫu). Lỗi bất kỳ dòng nào sẽ rollback toàn bộ đợt duyệt.
  - Chặn tạo phiếu định kỳ (`PERIODIC`) mà không gắn với kế hoạch đã duyệt (áp dụng cho cả tạo đơn và tạo hàng loạt).
  - **Đã chốt (20/12/2026):** chỉ người có quyền lập kế hoạch (`plan:create`) được tạo phiếu lẻ và tạo hàng loạt, gồm cả phiếu đột xuất và phiếu kiểm tra kết quả khắc phục. Chuyên viên không tự tạo phiếu, kể cả cho chính mình; chỉ nhận và chấm phiếu được giao.
  - Đã có module Thông báo trong ứng dụng (Plan 2): thông báo ngay cho Chuyên viên khi kế hoạch được duyệt và tự sinh phiếu.

### Bước 2 – Chấm tại nhà hàng [PDF s.10]
- **Đã chốt (20/12/2026):** Chuyên viên phải bấm **Nhận việc** (`POST /inspections/{id}/accept`, lưu `inspections.accepted_at`) trước khi bắt đầu. Server từ chối check-in khi phiếu chưa được nhận, áp dụng cả phiếu tại nhà hàng và từ xa. Nhận việc không đổi trạng thái phiếu (vẫn `ASSIGNED`); nhận lại nhiều lần giữ giờ đầu tiên. Migration `V20261219_1000__inspection_acceptance.sql`.
1. Bấm **Bắt đầu** → kiểm tra GPS: khoảng cách tới toạ độ nhà hàng ≤ bán kính. Server tự tính bằng `GeoUtils.distanceMeters`.
2. Đánh giá từng tiêu chí:
   - **Đạt** – ghi nhận.
   - **N/A** – trung lập, chưa đủ cơ sở kết luận (ngoại cảnh, thiết bị cũ…); **bắt buộc ghi lý do**.
   - **Không đạt** – **bắt buộc mô tả lỗi + ít nhất 1 ảnh/video**.
   - **Đã làm (17/11/2026):** ảnh bằng chứng (chấm, khiếu nại, khắc phục) chỉ nhận object key do server cấp qua presign-upload, của chính người gửi, và server kiểm tra object tồn tại trên kho (HEAD); link ngoài bị từ chối (`EVIDENCE_INVALID`).
3. Hoàn tất → gửi kết quả → sang bước 3.

### Bước 3 – CHT xác nhận [PDF s.11]
- Phần mềm thông báo CHT. CHT xem **từng lỗi** và bằng chứng. **Mỗi lỗi xử lý độc lập**.
- **Xác nhận** → ghi nhận lỗi, **tần suất +1** → khắc phục (bước 5).
  - **Đã làm (29/12/2026):** lúc +1 (CHT xác nhận hoặc khiếu nại bị bác) server tính lại tần suất, điểm và mức, vì các lỗi khác cùng nhà hàng + tiêu chí có thể đã được ghi nhận sau khi gửi phiếu. Hạn khi CHT xác nhận: mức không đổi thì giữ hạn cũ; mức nặng hơn thì hôm nay + số ngày của mức mới nhưng không muộn hơn hạn cũ; mức nhẹ hơn thì cộng thêm phần ngày chênh **(cách đặt hạn chờ KSVH xác nhận)**. Khiếu nại bị bác: hạn = ngày chốt + số ngày của mức mới. Lỗi quay lại sau nghiệm thu chưa đạt đã được tính lại lúc nghiệm thu nên không tính lần nữa.
- **Khiếu nại** → giải trình, bằng chứng → bước 4. CHT thấy trước ai sẽ xét, không phải chọn.
- Phiếu không có lỗi: CHT chỉ cần **xác nhận đã xem** → phiếu hoàn thành.
- **Đã làm (17/11/2026):** phiếu không lỗi sau khi gửi ở `AWAITING_ACK`; CHT của nhà hàng gọi `POST /inspections/{id}/acknowledge` → `COMPLETED`, lưu `acknowledged_by/at`. Màn `/qc` của CHT có mục "Phiếu chờ bạn xác nhận đã xem". Điểm tuân thủ trên dashboard tính cả phiếu `AWAITING_ACK`.

### Bước 4 – Xử lý khiếu nại [PDF s.12]
1. CHT gửi khiếu nại. PDF ghi CHT chọn **N người thẩm định**, **bắt buộc có 1 đại diện KSVH**.
   - **Đã chốt (20/12/2026):** người bị chấm không tự chọn người xét. Hệ thống tự đưa vào **OBM phụ trách nhà hàng** và **Trưởng nhóm KSVH**; Trưởng nhóm hoặc Quản lý KSVH mời thêm người khi cần (tối đa 5 người).
2. Mỗi người đánh giá lại: lỗi đúng hay sai.
3. Tất cả thống nhất → chốt kết luận. Không thống nhất → **họp để thống nhất** (Quản lý KSVH chủ trì [PDF s.6]) → chốt.
4. Kết luận:
   - **Khiếu nại đúng → bỏ lỗi**: lỗi bị loại, **không cộng tần suất, không phải khắc phục**.
     - **Đã làm (17/11/2026):** Giữ nguyên kết quả chấm gốc của Chuyên viên (`FAIL` là bất biến, tuân thủ Quy tắc số 4 – dữ liệu lịch sử không bị sửa). Đổi trạng thái finding thành `DISMISSED`. Tiêu chí có lỗi `DISMISSED` được tính tương đương đạt khi tính `adjustedComplianceScore` (Điểm tuân thủ sau khiếu nại) phục vụ dashboard và báo cáo. Giao diện chi tiết phiếu hiển thị tag "Không đạt – lỗi đã bỏ do khiếu nại".
   - **Khiếu nại sai → giữ lỗi**: lỗi giữ nguyên, **tần suất +1**, phải khắc phục.
     - **Đã làm (17/11/2026):** Khi giữ lỗi sau khiếu nại (`UPHELD`), hạn khắc phục được tính lại từ ngày chốt (`hôm nay + số ngày khắc phục theo mức rủi ro`) để nhà hàng có đủ thời gian khắc phục và tránh bị job quá hạn phạt +1 oan. Ghi chú vào lịch sử xử lý lỗi và quy định: **(chờ KSVH xác nhận)**.
   - **[ĐỀ XUẤT]** "Lỗi bị xoá" = đổi trạng thái DISMISSED, **không xoá dòng** (giữ lịch sử).

**Nhắc phản hồi biên bản.** Mỗi sáng lúc 08:00 giờ Việt Nam, nếu có lỗi `OPEN` từ biên bản nộp ít nhất 24 giờ trước, hệ thống gửi một tin cho Cửa hàng trưởng của từng nhà hàng. Tin mở mục Lỗi vi phạm trong app. Từng lỗi ngừng được tính vào tin nhắc sau khi được xác nhận hoặc khiếu nại. Cửa hàng trưởng vẫn tự phản hồi trong app.

### Bước 5 – Khắc phục & nghiệm thu [PDF s.13]
1. ~~CHT lập kế hoạch khắc phục kèm ngày hẹn. **Ngày hẹn ≤ hạn khắc phục của mức rủi ro** (vd M3 = 7 ngày).~~
2. CHT khắc phục, gửi ảnh bằng chứng.
   - **Đã đổi (20/12/2026, theo yêu cầu người dùng – chờ KSVH xác nhận vì khác PDF s.13):** bỏ bước lập kế hoạch. Lỗi `CONFIRMED` → CHT bấm **"Đánh dấu đã khắc phục"**, gửi ảnh/video bằng chứng (bắt buộc) + ghi chú (không bắt buộc, cột `remediation_note`) → `PENDING_VERIFICATION`. Lý do: ngày hẹn không ảnh hưởng tới job quá hạn/nhắc việc (đều tính theo hạn của mức rủi ro), lỗi sửa nhanh phải mở 2 form. Đã gỡ `POST /findings/{id}/remediation-plan` và `/findings/batch-remediation-plan`. Trạng thái `REMEDIATING`, cột `remediation_plan` / `remediation_target_date` và action `REMEDIATION_PLANNED` chỉ còn ở dữ liệu cũ; lỗi cũ đang `REMEDIATING` vẫn đánh dấu khắc phục được. Migration `V20261220_0900__finding_remediation_note.sql`.
   - **Đã chốt (20/12/2026, theo yêu cầu người dùng – chờ KSVH xác nhận):** lỗi mức **M3, M4** khi đánh dấu đã khắc phục bắt buộc ghi thêm **nguyên nhân** (`root_cause`) và **cách phòng tái diễn** (`preventive_action`), thay cho bước lập kế hoạch riêng; M1, M2 không cần. Máy chủ xét theo mức hiện tại của lỗi; nội dung từng vòng lưu trong lịch sử `REMEDIATION_SUBMITTED`. Migration `V20261220_1800__finding_root_cause.sql`.
3. Chuyên viên nghiệm thu:
   - **Đạt** → đóng lỗi. Mọi lỗi của phiếu đã đóng (hoặc bị bỏ) → **phiếu hoàn thành**.
   - **Chưa đạt** → phần mềm **tự +1 tần suất**, lỗi quay về `OPEN` để CHT xem lại: xác nhận rồi khắc phục, hoặc khiếu nại lần nữa (§5.3).
4. **Quá hạn** mà chưa nghiệm thu đạt → phần mềm **tự +1 tần suất** [PDF s.7, s.13] → cần job định kỳ.
   - **Đã làm (17/11/2026):** `FindingOverdueJob` chạy 00:05 hằng ngày (giờ VN): lỗi `CONFIRMED` / `REMEDIATING` / `PENDING_VERIFICATION` có hạn < hôm nay → ghi `finding_occurrence` nguồn `OVERDUE`, tính lại điểm/mức, **hạn mới = hôm nay + số ngày của mức mới**, về `CONFIRMED` (vòng mới), lịch sử action `OVERDUE` (người thực hiện = hệ thống). Hạn mới ở tương lai nên mỗi vòng chỉ +1 một lần. Lưu ý: tính cả lỗi đang chờ nghiệm thu (theo §5.3) – nếu Chuyên viên nghiệm thu chậm thì nhà hàng vẫn bị +1; cần Phòng KSVH xác nhận.
   - **Thông báo lúc 08:00 giờ Việt Nam.** Hệ thống đọc các sự kiện `OVERDUE` trong ngày để báo cho Cửa hàng trưởng và OBM, kể cả khi hạn khắc phục đã được cập nhật lúc 00:05.

---

### Thông báo qua nhóm Telegram

| Nhóm | Thành viên | Tin gửi |
|---|---|---|
| KSVH Phân công | Trưởng nhóm, Chuyên viên | 07:30. Lịch kiểm tra trong ngày và phiếu chưa nộp đã qua ngày dự kiến. |
| KSVH Phê duyệt | Trưởng nhóm, Quản lý KSVH | Ngay khi có kế hoạch chờ duyệt, khiếu nại mới hoặc khiếu nại cần họp. |
| KSVH Khắc phục | OBM, Quản lý KSVH | 08:00. Lỗi quá hạn và lỗi đến hạn ngày mai. Báo M4 ngay khi nộp biên bản có lỗi M4. |

Lịch gửi dùng giờ Việt Nam. Bot chỉ gửi bản tổng hợp khi có việc, tối đa 15 dòng mỗi danh sách. Tin nhóm gồm nội dung ngắn và đường dẫn vào app. Báo cáo khắc phục chỉ dùng dữ liệu từ phiếu đã nộp. Lỗi vừa quá hạn chỉ báo là quá hạn (tin riêng ghi kèm hạn mới), không tính thêm vào lỗi đến hạn ngày mai trong cùng buổi sáng. Ảnh bằng chứng xem trong app.

Cửa hàng trưởng nhận Telegram qua tin riêng nếu đã kết nối. Ban Giám đốc nhận cảnh báo M4 qua app và email. Quyền `system:config` quản lý kết nối nhóm. Một nhóm chỉ gắn với một mục đích nghiệp vụ. Quản trị cập nhật thành viên trực tiếp trong Telegram khi nhân sự thay đổi.

---

### Bổ sung theo tài liệu Word "Ví dụ quy trình kiểm tra ... YS-LTT" (chốt với người dùng 16/11/2026)
| Loại kiểm tra | Điều kiện | Phạm vi | Hình thức |
|---|---|---|---|
| Định kỳ tháng (`PERIODIC`) | Theo kế hoạch tháng đã duyệt | Đủ mọi tiêu chí của mẫu phiếu (vd 70 điểm), không ngoại lệ | Thực tế tại nhà hàng |
| Đột xuất (`SURPRISE`) | Rủi ro cao / dấu hiệu bất thường | Chỉ **chuyên đề** được kích hoạt = các **nhóm tiêu chí** được chọn | Thực tế hoặc từ xa |
| Kiểm tra kết quả khắc phục (`VERIFICATION`) | Sau khi nhà hàng gửi bằng chứng / lỗi chờ nghiệm thu | Các lỗi cần xác minh | Thực tế hoặc từ xa — **Đã làm (17/11/2026)**: gom các lỗi của nhà hàng vào 1 phiếu; chỉ nhận lỗi `PENDING_VERIFICATION` (đã gửi bằng chứng khắc phục, chờ KSVH xác nhận); kết quả Đạt đóng lỗi `CLOSED`, Chưa đạt phạt +1, về `OPEN` để CHT xem lại |

- **Bỏ "loại nhà hàng"**; mẫu phiếu chỉ còn giới hạn theo công ty.
- **GPS chưa bắt buộc:** nhà hàng không bắt buộc khai toạ độ; khi bắt đầu kiểm tra hệ thống chỉ **ghi nhận** vị trí (`VERIFIED` / `OUTSIDE_RADIUS` / `UNVERIFIED` / `REMOTE`), không chặn.
- **Điểm tuân thủ** (NT03) = tổng trọng số tiêu chí Đạt / tổng trọng số Đạt + Không đạt × 100, N/A không tính; trọng số = mức ảnh hưởng gốc 1–5. Khác và không thay thế điểm rủi ro.
- **Công thức rủi ro giữ theo PDF** (§6); các số trong Word (ngưỡng 1/6/12/20, hạ mức sau 2 kỳ, hệ số tái phạm 1,0–2,0, Phó/Trưởng phòng phê duyệt mức rủi ro) chỉ là minh hoạ — chưa áp dụng.
- **Đã làm Plan 5 (17/11/2026):**
  - **Phiếu kiểm tra kết quả khắc phục (`VERIFICATION`):** Gom các lỗi chờ nghiệm thu của nhà hàng vào một phiếu kiểm tra (thực tế hoặc từ xa). **Quy định (chờ KSVH xác nhận):** Chỉ nhận lỗi ở trạng thái `PENDING_VERIFICATION` (nhà hàng đã gửi bằng chứng), từ chối lỗi `REMEDIATING` (chưa gửi bằng chứng). Chuyên viên chấm: Đạt (`PASS` → `CLOSED`), Chưa đạt (`FAIL` → `OPEN`, +1 vi phạm, CHT xem lại).
  - **Đề xuất kiểm tra đột xuất (`SurpriseInspectionSuggestion`):** Hệ thống tự động phân tích điểm rủi ro, phát hiện nhà hàng có lỗi M4/M3 chưa khắc phục hoặc tiêu chí bị nâng mức, gợi ý các chuyên đề vi phạm cần kiểm tra. Nút "Gợi ý đột xuất" kèm Badge trên trang Danh sách phiếu kiểm tra cho phép 1 chạm tạo phiếu.
  - **Cảnh báo kế hoạch (`PriorFindingsWarning`):** Tự động phát hiện nhà hàng còn lỗi vi phạm chưa nghiệm thu từ tháng trước. Cảnh báo trực quan hiển thị trong chi tiết kế hoạch và form phân công khi lập kế hoạch tháng.
- Chưa làm (theo Word): xử lý giải trình nhiều cấp (cấp vận hành → OBM/Phó/Trưởng phòng → BGĐ, có "yêu cầu bổ sung"), kế hoạch khắc phục chi tiết (nguyên nhân gốc, biện pháp, người phụ trách), trạng thái "mở lại".

- **Số liệu trang Tổng quan (20/12/2026):** "Lỗi đang mở" = mọi lỗi chưa `CLOSED`/`DISMISSED`, gồm cả `APPEAL_MEETING`. "Đã quá hạn" = lỗi đang mở có hạn trước hôm nay **hoặc** đã từng bị job quá hạn ghi nhận (`finding_events.action = OVERDUE`), vì job 00:05 luôn đặt hạn mới. Danh sách lỗi lọc cùng định nghĩa bằng tham số `focus` (`ACTIVE`, `OVERDUE`, `HIGH_RISK`).

## 5. Máy trạng thái [ĐỀ XUẤT]

### 5.1 Kế hoạch kiểm tra (`inspection_plan`)
```
DRAFT → PENDING_APPROVAL → APPROVED
               │
               └→ REJECTED (lý do) → (sửa) → PENDING_APPROVAL
```
**Tiến độ và nhóm việc (20/12/2026, `PlanProgressService`)** – tính từ trạng thái phiếu, không lưu cột; phiếu `CANCELLED` không tính:
- Đã nộp = phiếu từ `SUBMITTED` trở đi. Trễ hạn = kế hoạch đã duyệt, nhà hàng chưa nộp và đã qua hạn riêng (không có thì lấy hạn kế hoạch). Đến hạn hôm nay chưa tính là trễ.
- Nhóm (`view`): `PENDING` chờ duyệt; `RUNNING` đã duyệt, chưa hoàn thành; `LATE` là phần trễ hạn của `RUNNING`; `DONE` đã hoàn thành; `DRAFT` gồm nháp và bị từ chối. Lọc tháng theo hạn hoàn thành.
- **Trạng thái hiển thị (`stage`, đã chốt 20/12/2026 theo sơ đồ "Luồng trạng thái Kế hoạch – Tiêu chí" ngày 25/09/2026):** Chờ duyệt phân công · Từ chối phân công · Đã duyệt phân công · **Đang thực hiện** khi có nhà hàng đầu tiên bắt đầu chấm · **Hoàn thành** khi mọi nhà hàng đã nộp và không còn lỗi tồn đọng (phiếu `AWAITING_ACK` hoặc `COMPLETED`; phiếu `SUBMITTED` là còn lỗi). Phiếu `AWAITING_ACK` không có lỗi nên mọi tiêu chí đã được xác nhận, không cần chờ CHT bấm đã xem.
- Duyệt khi ngày dự kiến đã qua: chỉ cảnh báo người duyệt, không chặn.
- Dòng không tạo được phiếu (mẫu / chuyên đề của công ty khác, đã ngưng hoặc hết tiêu chí, nhà hàng ngừng hoạt động): chặn gửi duyệt và duyệt với mọi vai trò, kể cả Quản trị hệ thống; màn chi tiết ghi lý do ở từng dòng (`issue`, `PlanAssignmentChecker`).

### 5.2 Phiếu chấm (`inspection`)
```
ASSIGNED → IN_PROGRESS (Bắt đầu + GPS hợp lệ) → SUBMITTED
SUBMITTED ── không lỗi ──→ AWAITING_ACK → COMPLETED (CHT đã xem)
SUBMITTED ── có lỗi ─────→ AWAITING_RESPONSE → IN_RESOLUTION → COMPLETED
ASSIGNED / IN_PROGRESS → CANCELLED (người có quyền huỷ, ghi lý do)
```
**Hạn chấm và danh sách biên bản (20/12/2026, `InspectionDueService`):**
- Hạn chấm = hạn riêng của dòng phân công, không có thì hạn kế hoạch; phiếu ngoài kế hoạch không có hạn. Trễ hạn = phiếu `ASSIGNED` / `IN_PROGRESS` đã qua hạn (đến hạn hôm nay chưa trễ).
- Lọc tháng: phiếu đã nộp theo ngày nộp; chưa nộp theo hạn chấm, không có hạn thì theo ngày tạo.
- Danh sách và chi tiết cùng hiện điểm tuân thủ **sau khiếu nại**; phiếu chưa nộp chỉ hiện số tiêu chí đã chấm. Biên bản in và PDF giữ điểm gốc lúc nộp.
- `ASSIGNED` gồm hai bước: chờ nhận việc (`accepted_at` trống) và đã nhận (`accepted_at` có giá trị); chỉ phiếu đã nhận mới sang được `IN_PROGRESS`.
- `IN_RESOLUTION`: còn ít nhất 1 lỗi đang khiếu nại hoặc khắc phục.
- `COMPLETED`: mọi lỗi CLOSED hoặc DISMISSED.
- Từ `SUBMITTED` trở đi, kết quả chấm **bất biến** với Chuyên viên (CLAUDE.md quy tắc 4).

### 5.3 Lỗi (`finding`) – mỗi tiêu chí Không đạt sinh 1 lỗi
```
OPEN ──(CHT xác nhận)────────────────→ CONFIRMED (+1)
OPEN ──(CHT khiếu nại, OBM + Trưởng nhóm, mời thêm tối đa 5)─→ APPEALED
APPEALED ──(100% đồng thuận giữ lỗi)──→ CONFIRMED (+1)
APPEALED ──(100% đồng thuận bỏ lỗi)───→ DISMISSED (kết thúc, tiêu chí đổi sang PASS)
APPEALED ──(bất đồng ý kiến)──────────→ APPEAL_MEETING
APPEAL_MEETING ──(Quản lý KSVH chốt giữ)─→ CONFIRMED (+1, ghi biên bản họp)
APPEAL_MEETING ──(Quản lý KSVH chốt bỏ)──→ DISMISSED (kết thúc, tiêu chí đổi sang PASS, ghi biên bản họp)
CONFIRMED ──(CHT đánh dấu đã khắc phục: bằng chứng + ghi chú)→ PENDING_VERIFICATION
REMEDIATING (chỉ còn ở dữ liệu cũ) ──(CHT đánh dấu đã khắc phục)→ PENDING_VERIFICATION
PENDING_VERIFICATION ──(CV: đạt)─────→ CLOSED             (kết thúc)
PENDING_VERIFICATION ──(CV: chưa đạt, bắt buộc ghi lý do)→ OPEN (+1, CHT xem lại: xác nhận hoặc khiếu nại)
REMEDIATING/PENDING_VERIFICATION ──(quá hạn, job)→ CONFIRMED (+1, vòng mới)
```
Mỗi "+1" ghi một dòng `finding_occurrence` (nhà hàng, tiêu chí, thời điểm, nguồn: CONFIRMED / APPEAL_UPHELD / VERIFY_FAILED / OVERDUE). Tần suất **đếm từ bảng này**, không lưu dạng số cộng dồn.

**Đã chốt (20/12/2026, theo sơ đồ "Luồng trạng thái Kế hoạch – Tiêu chí" ngày 25/09/2026) – nghiệm thu chưa đạt quay lại bước CHT kiểm tra lỗi:**
- Khiếu nại lại mở **vòng khiếu nại mới** (`appeal_round` + 1): hội đồng và kết luận mới, ý kiến vòng cũ giữ trong `appeal_reviews`. Người nghiệm thu chưa đạt không được thẩm định khiếu nại đó.
- **Người dùng chốt 20/12/2026 (khác sơ đồ):** sơ đồ ghi +1 cả lúc chưa đạt lẫn lúc CHT xác nhận / khiếu nại bị bác. Phần mềm chỉ +1 **một lần** cho mỗi lần chưa đạt (lúc nghiệm thu); bước xác nhận sau đó không cộng thêm.
- Lỗi được bỏ (`DISMISSED`) ở vòng sau: các dòng `finding_occurrence` giữ làm lịch sử nhưng không tính tần suất (§6.3).
- Khi lỗi đang `OPEN` thì job quá hạn không chạy (giống lần phản hồi đầu, xem Q5).

**Đã làm Plan 1 (17/11/2026):**
- Hội đồng thẩm định khiếu nại, cách chọn theo quyết định 20/12/2026 (khiếu nại gửi trước đó giữ nguyên người đã chọn):
  - Mặc định 2 người: OBM của nhà hàng + Trưởng nhóm đã lập kế hoạch (không có thì người tạo phiếu, rồi tới Trưởng nhóm khác đang hoạt động). Thiếu OBM hoặc Trưởng nhóm → từ chối, báo liên hệ Phòng KSVH. CHT xem trước qua `GET /findings/{id}/appeal-panel`.
  - Người có `finding:assign-reviewers` mời thêm qua `POST /findings/{id}/appeal-reviewers` khi còn `APPEALED`: KSVH_LEAD, KSVH_MANAGER, KSVH_INSPECTOR hoặc OBM của nhà hàng; tổng tối đa 5 người (`app.inspection.max-appeal-reviewers`). Ghi lịch sử và báo tin cho người được mời.
  - Chuyên viên đã chấm lỗi và CHT của nhà hàng không được thẩm định.
- Mỗi người gửi ý kiến độc lập (`POST /findings/{id}/appeal-reviews` với `FINDING_VALID` / `FINDING_INVALID` kèm nhận xét).
- Hệ thống tự động chốt khi tất cả đã thẩm định: 100% đồng thuận `FINDING_INVALID` → `DISMISSED` (huỷ lỗi, không +1, cập nhật kết quả tiêu chí trên phiếu thành `PASS`); 100% đồng thuận `FINDING_VALID` → `CONFIRMED` (+1); bất đồng ý kiến → `APPEAL_MEETING`.
- Ở trạng thái `APPEAL_MEETING`, Quản lý KSVH chủ trì họp thống nhất và kết luận (`POST /findings/{id}/conclude-appeal` kèm `meetingNotes`).
- API danh sách việc cần làm: `GET /findings/pending-reviews`. Giao diện web và mobile hỗ trợ xem hội đồng thẩm định, gửi ý kiến đánh giá, tab "Chờ tôi thẩm định".


---

## 6. Quy tắc tính rủi ro [PDF s.14–16]

### 6.1 Công thức
```
Điểm rủi ro = Mức ảnh hưởng (hiệu lực) × Tần suất lỗi
```
Tính theo cặp **(nhà hàng, tiêu chí)**.

### 6.2 Mức rủi ro (ví dụ – lấy từ danh mục 7)
| Mức | Tên | Khoảng điểm (PDF) | Hạn khắc phục | Hành động |
|---|---|---|---|---|
| M1 | Thấp | 0 – 1 | 60 ngày | Theo dõi và chuẩn hoá |
| M2 | Trung bình | 1 – 6 | 30 ngày | Khắc phục có kế hoạch |
| M3 | Cao | 6 – 12 | 7 ngày | Khắc phục, phòng ngừa, kiểm tra lại |
| M4 | Nghiêm trọng | 12 – 20 | 1 ngày | Lập biên bản, báo cáo lãnh đạo |

**Đã chốt 12/11/2026:** khoảng `[min, max)` (điểm 1 → M2, điểm 6 → M3 như ví dụ s.16), mức cao nhất `[12, +∞)`. Thang mức ảnh hưởng **1–5**, nâng mức không vượt quá 5. *(21/12/2026: bỏ ô nhập mức trần trên giao diện vì trùng với thang 1–5.)*

**Đã làm (12/11/2026):** danh mục 5–9 trên `/admin` nhóm "Danh mục thiết lập" (migration `V20261112_1700__criteria_catalog.sql`). Số liệu M1–M4, kỳ đếm 6 tháng, ngưỡng 3 lần / +1 bậc / trần 5 / hạ lại 6 tháng được nạp sẵn là **ví dụ PDF – chờ Phòng KSVH xác nhận**. Tần suất và nâng mức lưu theo phiên bản ngày hiệu lực (không áp dụng ngược, không sửa bản cũ).

**Đã làm (16/11/2026):** bộ tính thuần `vn.ksvh.qc.risk.RiskCalculator` (unit test TC-1…TC-5) dùng khi gửi phiếu và khi nghiệm thu chưa đạt; đọc kỳ đếm, quy tắc nâng mức, bảng mức **đang hiệu lực tại ngày tính**. Lỗi lưu cả `base_impact` (gốc) và `effective_impact` (sau nâng mức); điểm = effective × tần suất. **Q3 đã chốt 21/12/2026:** kỳ đếm và kỳ hạ mức tính theo **tháng dương lịch** (kỳ 6 tháng tại T8 = T3..T8). Q4 đã chốt 17/11/2026: vòng mới tính lại hạn theo mức mới. Mô phỏng trên giao diện gọi `GET /api/v1/risk/preview` (cùng bộ tính).

**Đã làm (19/11/2026) – ngưỡng nâng / hạ mức riêng theo nhà hàng:** quy tắc nâng mức (danh mục 9) là **một chuỗi phiên bản chung** cho cả chuỗi. Nhà hàng cần khác (vd fine dining Tenku, Ussina) khai báo **ngưỡng nâng mức riêng** (`org_units.escalation_threshold`, 2–50 lần) và/hoặc **số tháng hạ mức riêng** (`org_units.escalation_reset_months`, 1–24); để trống = theo quy tắc chung. Số bậc nâng và mức trần luôn theo quy tắc chung. **Kỳ đếm tần suất dùng chung** (danh mục 8), không khai báo trên mẫu phiếu – tần suất đếm theo (nhà hàng, tiêu chí), phiếu đột xuất không có mẫu. Mọi chỗ tính rủi ro đi qua `RiskAssessor.rulesFor(...)`. Giá trị khởi tạo: USS-LM81, TNK-LM81 ngưỡng riêng 2 lần – **chờ Phòng KSVH xác nhận**. Migration `V20261119_1900__restaurant_escalation_override.sql` (thay chính sách STANDARD/STRICT của `V20261119_1400`, `V20261119_1700`).

### 6.3 Đếm tần suất theo kỳ [PDF s.15]
- Cộng **mọi** lần lỗi của cùng tiêu chí, tại cùng nhà hàng, trong **kỳ đếm gần nhất** (số tháng theo cấu hình có ngày hiệu lực; PDF gợi ý 3 hoặc 6).
- **Đã làm (17/11/2026, theo yêu cầu người dùng):** kỳ đếm không còn khoá 3/6 – nhập số tháng bất kỳ **1–24** (DB `ck_frequency_configs_period_months`, `@Min/@Max` ở `FrequencyConfigRequest`, form có gợi ý nhanh 3/6/12). Bộ tính `RiskCalculator` vốn đã hỗ trợ mọi kỳ ≥ 1 tháng.
- Lỗi cũ hơn kỳ đếm tự ra khỏi kỳ. Tháng Đạt xen kẽ **không xoá** các lần lỗi trước trong kỳ.
- Lỗi bị bỏ do khiếu nại đúng: **không tính**.

### 6.4 Nâng mức ảnh hưởng [PDF s.16]
1. **Ngưỡng:** cùng tiêu chí, cùng nhà hàng, lỗi ≥ ngưỡng (vd 3) lần trong kỳ đếm.
2. **Nâng bậc:** mức ảnh hưởng +N bậc (vd +1), tối đa mức trần.
3. **Phạm vi:** chỉ nhà hàng tái phạm (A nâng 1 → 2; B cùng tiêu chí vẫn là 1).
4. **Hạ lại:** đủ 1 kỳ hạ (vd 6 tháng) liên tục không lỗi tiêu chí đó → về mức gốc. Lỗi lại trong thời gian chờ → đếm lại từ lần lỗi mới.

### 6.5 Ví dụ kiểm thử (dùng làm unit test)
**TC-1 – Đếm theo kỳ [PDF s.15]:** kỳ 6 tháng, đang tính tại T8. Lỗi ở T1, T2, T3, T5, T8; Đạt ở T4, T6, T7. → Kỳ = T3..T8, **tần suất = 3**.

**TC-2 – Nâng mức "Bàn ghế bụi" [PDF s.16]:** ảnh hưởng gốc 1, ngưỡng 3, +1 bậc.

| Lần lỗi | Ảnh hưởng | Điểm | Mức kỳ vọng | Nếu không nâng |
|---|---|---|---|---|
| 1 | 1 | 1 | M2 | 1 · M2 |
| 2 | 1 | 2 | M2 | 2 · M2 |
| 3 | 2 ▲ | 6 | M3 (hạn 7 ngày) | 3 · M2 |
| 4 | 2 | 8 | M3 | 4 · M2 |

**TC-3 – Hạ mức [PDF s.16]:** nhà hàng A bị nâng ở T3; T4→T9 không lỗi → **T10 về mức gốc 1**. Biến thể: lỗi lại ở T7 → kỳ 6 tháng đếm lại từ T7.

**TC-4 – Phạm vi:** A bị nâng, B cùng tiêu chí chưa tái phạm → B vẫn dùng ảnh hưởng gốc.

**TC-5 – Khiếu nại đúng:** lỗi DISMISSED → không có `finding_occurrence`, tần suất không đổi.

---

## 7. Hệ quả cho kiến trúc (đã duyệt 12/11/2026)

Khung đang giả định "phiên chấm → tổng điểm → SUBMITTED/APPROVED", role ADMIN/MANAGER/AUDITOR và module `location`, `checklist`, `audit`. Đề xuất đổi sang:

| Module backend | Nội dung | Thay cho |
|---|---|---|
| `auth`, `user` | giữ nguyên; thêm 8 role ở §2 | ADMIN/MANAGER/AUDITOR |
| `organization` | công ty, nhà hàng (toạ độ, bán kính, CHT, OBM, loại) | `location` |
| `criteria` | nhóm tiêu chí, tiêu chí, mẫu phiếu, mức rủi ro, cấu hình tần suất, quy tắc nâng mức | `checklist` |
| `plan` | kế hoạch kiểm tra, phê duyệt | mới |
| `inspection` | phiếu chấm, check-in GPS, kết quả từng tiêu chí | `audit` |
| `finding` | lỗi, khiếu nại & thẩm định, khắc phục & nghiệm thu, job quá hạn | mới |
| `risk` | tính tần suất, điểm, mức, nâng/hạ ảnh hưởng (thuần, dễ test) | mới |
| `notification` | nhắc việc | mới |
| `audit` | nhật ký hệ thống ghi vết thao tác quản trị, phân quyền, huỷ phiếu, đổi cấu hình rủi ro | mới |
| `media`, `report` | giữ nguyên; `media` thêm video | – |

Việc kéo theo: sửa danh sách module trong CLAUDE.md gốc; sửa "tự tính tổng điểm" thành "tự tính tần suất/điểm rủi ro"; quy tắc 4 (bất biến sau SUBMITTED) giữ nguyên ý.

---

## 8. Câu hỏi còn mở (hỏi Phòng KSVH / Ban Giải pháp)

| # | Câu hỏi | Ảnh hưởng tới |
|---|---|---|
| Q1 | ~~Biên khoảng điểm, thang ảnh hưởng~~ – **đã chốt 12/11/2026**: `[min, max)`, thang 1–5, điểm > 20 vẫn là M4. Còn chờ KSVH xác nhận số ngày / khoảng điểm thực tế. | Bảng `risk_levels` |
| Q2 | Một tiêu chí lỗi nhiều lần trong cùng tháng (chấm lại, nghiệm thu chưa đạt, quá hạn) tính mấy lần? Quá hạn **và** nghiệm thu chưa đạt cùng một vòng có +2 không? | `finding_occurrence` |
| Q3 | ~~Kỳ đếm cuốn theo **tháng dương lịch** (T3–T8) hay theo **số ngày** (180 ngày trước)?~~ – **đã chốt 21/12/2026**: tháng dương lịch, tính lùi và gồm cả tháng phát sinh lỗi [PDF s.15]. | Hàm đếm tần suất |
| Q4 | ~~Hạn khắc phục lấy theo mức lúc xác nhận hay tính lại mỗi vòng?~~ – **đã chốt 17/11/2026**: mỗi vòng mới (nghiệm thu chưa đạt / quá hạn) hạn = ngày mở vòng + số ngày khắc phục của **mức sau khi tính lại**. | Hạn của vòng khắc phục |
| Q5 | CHT có hạn phản hồi (xác nhận/khiếu nại) không? Quá hạn có tự coi là xác nhận không? | Job, trạng thái OPEN |
| Q6 | ~~CHT chọn người thẩm định từ danh sách nào? N tối thiểu/tối đa?~~ (chốt 20/12/2026, §5.3). Ai nhập kết luận cuộc họp? Có hạn xử lý khiếu nại không? (chi tiết + thiết kế: [PLAN_APPEAL_REVIEW_AND_NOTIFICATION.md](PLAN_APPEAL_REVIEW_AND_NOTIFICATION.md)) | Khiếu nại |
| Q7 | "% tuân thủ" và "6/9 tiêu chí" trên dashboard [s.1] tính thế nào? N/A có bị loại khỏi mẫu số không? | Báo cáo |
| Q8 | ~~Một kế hoạch gồm nhiều phiếu (nhiều nhà hàng)? Chu kỳ lập kế hoạch (tháng)? Mã phiếu `PER-2610-NH002-01` có phải `PER-<yyMM>-<mã NH>-<stt>`?~~ – **Đã làm 17/11/2026**: 1 kế hoạch chứa nhiều dòng phân công (mỗi nhà hàng 1 dòng/kế hoạch), duyệt tự sinh phiếu theo mã `PER-<yyMM>-<mã NH>-<stt>`. Phiếu định kỳ bắt buộc thuộc kế hoạch đã duyệt. (Chờ KSVH xác nhận thực tế). | `plan`, `inspection_plan_assignments`, mã phiếu |
| Q9 | Kênh thông báo gồm trong app, email, Web Push và Telegram. Telegram có tin riêng và ba nhóm nghiệp vụ theo mục Thông báo qua nhóm Telegram. | `notification` |
| Q10 | Video bằng chứng: giới hạn dung lượng/thời lượng? CHT, OBM dùng giao diện điện thoại hay dashboard? | `media`, frontend |
| Q11 | Chuyên viên có được chấm lại/sửa sau khi gửi không (ví dụ mất mạng giữa chừng)? Có cần chữ ký CHT tại chỗ không? | `inspection` |
| Q12 | Lỗi M4 "lập biên bản, báo cáo lãnh đạo": phần mềm cần sinh biên bản PDF và tự gửi Ban Giám đốc không? | `report`, `notification` |
