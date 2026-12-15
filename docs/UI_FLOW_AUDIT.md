# Rà soát luồng giao diện KSVH QC — 15/12/2026

Rà bằng cách chạy app thật (backend :8088, frontend HTTP :5273, DB dev), đăng nhập từng vai trò, đi theo 6 bước PDF
(DOMAIN_SPEC §4). Kiểm tra trên PC 1440×900, iPad ngang 1024×768 (`/admin`), iPad dọc 768×1024 và điện thoại 375×812 (`/qc`).
Chưa sửa code nào.

**Kiểm tra tĩnh:** `npm run typecheck`, `npm run lint`, `npm run build` đều **sạch** (dù có ~130 file đang sửa dở chưa commit).

**Giới hạn:** máy không có MinIO/Docker và frontend chạy HTTP trong khi kho ảnh cấu hình `https://localhost:5273`,
nên **không upload ảnh được** → chưa đi hết các nhánh cần ảnh: chấm *Không đạt*, gửi bằng chứng khắc phục, nghiệm thu.
Chưa thử: iPad ngang cho `/qc`, phiếu VERIFICATION, họp khiếu nại (APPEAL_MEETING), job quá hạn.

## Tổng kết

| Bước | Vai trò | Kết quả |
|---|---|---|
| 1. Lập & duyệt kế hoạch | Trưởng nhóm → Quản lý | ✅ Chạy đúng: tạo → gửi duyệt → bắt buộc lý do khi từ chối → duyệt tự sinh phiếu `PER-2701-COCO-TP-02` + thông báo |
| 2. Chấm tại nhà hàng | Chuyên viên (iPad dọc) | ⚠️ Bắt đầu, chấm, lưu nháp, chấm nhanh, gửi phiếu không lỗi đều được. **Lỗi hàng đợi ảnh (#2)** |
| 3. CHT xác nhận | CHT (điện thoại) | ✅ Xác nhận đã xem → hoàn thành; xác nhận lỗi; lập kế hoạch khắc phục (giới hạn ngày đúng) |
| 4. Khiếu nại & thẩm định | CHT → hội đồng | ❌ Gửi được, nhưng **ô tìm người không hoạt động (#3)** và **Trưởng nhóm được chọn nhưng không có quyền thẩm định → kẹt (#4)** |
| 5. Khắc phục & nghiệm thu | CHT, Chuyên viên | ⏸ Chưa thử được (cần ảnh) |
| 6. Xem báo cáo | Ban Giám đốc | ✅ Chỉ thấy nút xem + Xuất CSV (đúng quyền chỉ xem). ⚠️ 2 request 403 (#5, #6) |
| Danh mục & quản trị | admin | ✅ 19 màn `/admin` tải được, không request nào lỗi |

## Lỗi cần sửa (theo mức ưu tiên)

### Cao
1. **#2 Hàng đợi ảnh khoá nút gửi phiếu vĩnh viễn** — `features/media/hooks/useOfflineSync.ts`
   - Ảnh chỉ bị gỡ khỏi IndexedDB khi upload **thành công**. Bấm ✕ xoá ảnh, hay đổi tiêu chí từ Không đạt sang Đạt, đều **không** gỡ ảnh
     → banner "Còn 1 tệp chờ tải lên", nút "Chờ đồng bộ 1 tệp…" bị khoá.
   - Lỗi upload bị nuốt (`catch { break }`), chỉ thử lại khi trình duyệt phát sự kiện `online` — khi đang có mạng mà upload lỗi
     thì không bao giờ thử lại, không có nút "Thử lại", người dùng không biết là lỗi.
   - Khi đồng bộ được, ảnh vẫn gắn vào tiêu chí đã đổi sang Đạt.
   - Hướng sửa: xoá mục hàng đợi khi xoá ảnh / đổi kết quả; báo lỗi rõ + nút thử lại; thử lại định kỳ khi online.
2. **#4 Trưởng nhóm được chọn làm người thẩm định nhưng không có quyền thẩm định** —
   `backend/.../finding/FindingQueryService.java:130` đưa `KSVH_LEAD` vào danh sách ứng viên, nhưng `KSVH_LEAD` không có
   `finding:review-appeal` → `GET /findings/pending-reviews` 403, không gửi được ý kiến → khiếu nại kẹt ở APPEALED mãi.
   Đây là câu hỏi mở Q6 (DOMAIN_SPEC §2.1). **Cần chốt:** bỏ Trưởng nhóm khỏi danh sách ứng viên, *hoặc* cấp quyền cho Trưởng nhóm (migration mới).
   (Khiếu nại test trên lỗi #726 đang chờ `lead` + `manager`.)
3. **#3 Ô tìm người thẩm định không lọc được** — `inspections/components/FindingAppealFormSection.tsx:60`: `label` là JSX nên
   antd `Select` không tìm theo tên; gõ bất kỳ chữ nào cũng ra "Trống". Cần `optionFilterProp`/`filterOption` theo chuỗi tên + username.

### Trung bình
4. **#1 Nhãn vai trò viết cứng, sai** — `components/layout/SidebarProfile.tsx:29-37`: Trưởng nhóm hiện "Quản lý KSVH";
   dùng mã `QC_INSPECTOR` không tồn tại. `app/router/MobileShell.tsx:99`: mọi vai trò không phải CHT/SYSTEM_ADMIN (cả OBM) đều hiện "Chuyên viên KSVH".
   Nên dùng `roleLabel()` từ `@/permissions` (vi phạm quy tắc 2: không rải chuỗi role).
5. **#5 `/admin/findings` luôn gọi `pending-reviews`** (`inspections/hooks/useFindingData.ts:38`) → 403 với Trưởng nhóm, BGĐ.
   Cần `enabled: can(FINDING.REVIEW_APPEAL)` và ẩn tab "Chờ tôi thẩm định".
6. **#6 `/admin/reports` gọi danh sách user** (`reports/components/ReportFilterBar.tsx:37`) → 403 với BGĐ (không có `user:read`),
   bộ lọc chuyên viên trống. Cần endpoint danh sách chuyên viên rút gọn theo quyền `report:read`, hoặc ẩn bộ lọc.
7. **Hạn khắc phục hiển thị mâu thuẫn** — hộp "Xác nhận lỗi" ghi "khắc phục trong vòng **30 ngày**" và form kế hoạch ghi
   "Hạn tối đa 17/12/2026 (**30 ngày**, mức M2)" trong khi hạn thật chỉ còn 2 ngày (`FindingActionModal.tsx:104`).
   Nên hiển thị hạn thật (`dueDate`) và số ngày còn lại.
8. **Gửi phiếu chấm không có hộp xác nhận** — sau khi gửi phiếu là bất biến (quy tắc 4) nên cần hỏi lại trước khi gửi.
9. **Màn `/qc` của CHT dùng KPI/tab của Chuyên viên** — "Phiếu cần chấm 0 · 0 đang chấm", "Lịch tháng này", tab "Việc chấm",
   nút "Lịch việc" không có ý nghĩa với CHT. Danh sách "Phiếu chờ xác nhận đã xem" lặp ở cả Tổng quan và Vi phạm, đẩy lỗi thật xuống dưới.

### Thấp / giao diện
10. Số thứ tự tiêu chí trong màn chấm nhảy cóc trong cùng nhóm (1, 8, 15, 16, 22…) khi hiển thị 2 cột.
11. Màn chấm có 2 nút quay lại chồng nhau (header và dưới mã phiếu).
12. Form kế hoạch: vẫn còn cột "Ngày chấm dự kiến" và cảnh báo "trùng 4 ngày" dù nghiệp vụ đã bỏ ngày theo nhà hàng (20/11);
    dropdown chuyên viên quá hẹp, tên bị cắt "Võ Th…"; ô chọn nhà hàng phải gõ chữ mới mở danh sách.
13. Nhãn mức rủi ro không nhất quán: cùng M2 lúc "Trung bình", lúc "Mức 2 - Nghiêm trọng" (dữ liệu snapshot cũ?).
14. Bảng kế hoạch ở 1024px ẩn cột Trạng thái và Hạn — iPad ngang không thấy trạng thái kế hoạch.
15. Người thẩm định thứ 2 bị thu thành "+ 1 …" trên điện thoại, không thấy tên.
16. Hộp xác nhận đăng xuất trên `/qc` dùng modal của antd desktop thay vì `confirmMobile`.
17. Console: cảnh báo antd `Descriptions labelStyle` lỗi thời (`profile/pages/admin/ProfilePage.tsx`).
18. Dashboard "10 cơ sở thấp nhất" đều đúng 93.5% — cần kiểm tra dữ liệu/công thức.

## Cần Phòng KSVH xác nhận
- Q6: Trưởng nhóm có tham gia thẩm định khiếu nại không (quyết định cách sửa #4).
- Chuyên viên có được **tự tạo phiếu** cho mình trên `/qc` không (nút "+ Tạo phiếu" đang bật; bảng quyền §2.1 không có quyền này cho Chuyên viên).

## Dữ liệu test đã tạo trên DB dev
Kế hoạch `KH-202701-002` (đã duyệt) → phiếu `PER-2701-COCO-TP-02` (70/70 Đạt, chờ CHT xem); phiếu `PER-2701-COCO-CRM-01` đã xác nhận đã xem;
lỗi #945 (Marukame Aeon) đã xác nhận + lập kế hoạch khắc phục; lỗi #726 (Marukame Bến Thành) đang khiếu nại.
