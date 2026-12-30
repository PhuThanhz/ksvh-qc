# Sổ tay Hướng dẫn Sử dụng Hệ thống KSVH QC

Hệ thống Quản lý và Kiểm soát Vận hành (KSVH QC) chuẩn hoá toàn bộ quy trình kiểm soát chất lượng vận hành nhà hàng, từ lập kế hoạch, chấm điểm hiện trường bằng thiết bị di động, khiếu nại hội đồng thẩm định, theo dõi khắc phục đến báo cáo điều hành và phân tích rủi ro.

---

## 1. Phân quyền và Trách nhiệm theo 8 Vai trò

| Vai trò | Mã quyền | Trách nhiệm chính |
|---|---|---|
| **Quản trị hệ thống** | `SYSTEM_ADMIN` | Quản trị tài khoản người dùng, phân quyền vai trò, giám sát nhật ký kiểm toán hệ thống. |
| **Quản trị nghiệp vụ** | `BUSINESS_ADMIN` | Cấu hình danh mục công ty, nhà hàng, tổ chức, hồ sơ nhân viên. |
| **Trưởng nhóm KSVH** | `KSVH_LEAD` | Lập kế hoạch kiểm tra tháng, phân công chuyên viên, quản lý danh mục tiêu chí và mẫu phiếu. |
| **Quản lý KSVH** | `KSVH_MANAGER` | Phê duyệt kế hoạch kiểm tra tháng, chủ trì giải quyết bất đồng khiếu nại, giám sát báo cáo và hồ sơ rủi ro. |
| **Chuyên viên KSVH** | `KSVH_INSPECTOR` | Check-in GPS tại nhà hàng, chấm điểm tiêu chí, chụp ảnh vi phạm đóng dấu hiện trường, nghiệm thu kết quả khắc phục. |
| **Cửa hàng trưởng** | `STORE_MANAGER` | Ký xác nhận biên bản kiểm tra, khiếu nại lỗi vi phạm trong 24h, cập nhật phương án và bằng chứng khắc phục. |
| **Quản lý khu vực (OBM)** | `OBM` | Tham gia hội đồng thẩm định khiếu nại, đôn đốc nhà hàng khắc phục vi phạm, theo dõi xếp hạng khu vực. |
| **Ban Giám đốc** | `EXECUTIVE` | Xem bảng điều hành tổng hợp, nhận cảnh báo lỗi nghiêm trọng M4, theo dõi phân tích rủi ro và Pareto vi phạm. |

---

## 2. Quy trình Vận hành 6 Giai đoạn

### Giai đoạn 1: Lập Kế hoạch Kiểm tra Tháng & Phân công
- **Người thực hiện:** Trưởng nhóm KSVH (`KSVH_LEAD`).
- **Thao tác:**
  1. Vào menu **Kế hoạch kiểm tra** $\rightarrow$ bấm **Tạo kế hoạch mới**.
  2. Chọn tháng/năm, công ty và mẫu phiếu áp dụng.
  3. Chọn danh sách nhà hàng cần kiểm tra. Hệ thống tự động hiển thị thẻ cảnh báo nếu nhà hàng còn lỗi vi phạm tồn đọng chưa nghiệm thu.
  4. Phân công Chuyên viên KSVH phụ trách từng nhà hàng và chỉ định ngày kiểm tra dự kiến.
  5. Bấm **Gửi phê duyệt** để chuyển kế hoạch sang Quản lý KSVH.

### Giai đoạn 2: Phê duyệt Kế hoạch Kiểm tra
- **Người thực hiện:** Quản lý KSVH (`KSVH_MANAGER`).
- **Thao tác:**
  1. Nhận thông báo chuông hoặc email về kế hoạch mới chờ duyệt.
  2. Ở tab **Chờ duyệt**, bấm **Xem và duyệt** để xem tóm tắt (số nhà hàng, việc của từng chuyên viên, nơi còn lỗi cũ) và cảnh báo nếu ngày dự kiến đã qua.
  3. Chọn **Phê duyệt**: Hệ thống tự động tạo toàn bộ các phiếu kiểm tra định kỳ tương ứng cho các chuyên viên.
  4. Hoặc chọn **Từ chối**: Nhập lý do từ chối để Trưởng nhóm điều chỉnh lại.

### Giai đoạn 3: Thực hiện Chấm điểm Kiểm tra tại Hiện trường (Mobile)
- **Người thực hiện:** Chuyên viên KSVH (`KSVH_INSPECTOR`).
- **Thao tác trên điện thoại di động (`/qc`):**
  1. Đăng nhập vào hệ thống trên trình duyệt Safari / Chrome.
  2. Mở **Việc của tôi → Nhận việc** và xác nhận phiếu được phân công. Phiếu chuyển sang **Đã nhận** để mở lại khi tới nhà hàng.
  3. **Check-in GPS:** Khi tới nhà hàng, mở phiếu, bấm **Lấy vị trí của tôi** (máy đã từng cho phép vị trí thì phần mềm tự đo). Xem điểm trên bản đồ, khoảng cách đến nhà hàng và sai số. Chọn **Đo lại** nếu vị trí chưa đúng hoặc **Bắt đầu kiểm tra** nếu đã đúng; vị trí đo quá 2 phút sẽ được đo lại. Vị trí ngoài bán kính vẫn cho bắt đầu và được ghi trên biên bản. Nếu GPS yếu hoặc thiết bị không cấp vị trí, có thể thử lại hoặc bấm **Bắt đầu khi chưa xác minh**, biên bản ghi trạng thái **Chưa xác minh vị trí**. Phiếu từ xa bắt đầu mà không cần GPS.
  4. **Chấm điểm tiêu chí:** Lướt qua từng nhóm tiêu chí. Với tiêu chí KHÔNG ĐẠT:
     - Chọn mức độ vi phạm.
     - Chụp ảnh bằng chứng trực tiếp bằng camera điện thoại. Hệ thống tự động gắn watermark (thời gian thực, toạ độ GPS, tên chuyên viên và tên nhà hàng).
     - Nhập mô tả lỗi vi phạm chi tiết.
  5. *Cơ chế lưu nháp ngoại tuyến:* Mọi thao tác chấm điểm được tự động lưu vào máy (`localStorage`). Nếu mất sóng hoặc tải lại trang, bài chấm không bị mất.
  6. Sau khi hoàn tất chấm tất cả tiêu chí $\rightarrow$ Cửa hàng trưởng ký tên xác nhận $\rightarrow$ Chuyên viên bấm **Nộp phiếu kiểm tra**.

### Giai đoạn 4: Xác nhận Biên bản & Quy trình Khiếu nại Hội đồng
- **Người thực hiện:** Cửa hàng trưởng (`STORE_MANAGER`), Hội đồng thẩm định (`KSVH` + `OBM`), Quản lý KSVH.
- **Thao tác:**
  1. Cửa hàng trưởng nhận thông báo biên bản kiểm tra mới.
  2. Có thời hạn **24 giờ** để xem xét từng lỗi vi phạm:
     - Nếu đồng ý: Bấm **Xác nhận lỗi**.
     - Nếu không đồng ý: Bấm **Khiếu nại**, nhập lý do và đính kèm ảnh phản biện. Hệ thống tự mời OBM phụ trách và Trưởng nhóm KSVH. Trưởng nhóm hoặc Quản lý KSVH có thể mời thêm người, tối đa 5 người trong hội đồng.
     - Từ 24 giờ sau khi nộp biên bản, lúc 08:00 mỗi sáng app nhắc Cửa hàng trưởng nếu nhà hàng còn lỗi chờ phản hồi. Bấm thông báo để mở danh sách lỗi và xử lý.
  3. **Thẩm định khiếu nại:** Từng thẩm định viên vào tab "Chờ tôi thẩm định" để bỏ phiếu:
     - 100% đồng thuận Bỏ lỗi $\rightarrow$ Lỗi được huỷ bỏ, tiêu chí chuyển thành ĐẠT.
     - 100% đồng thuận Giữ lỗi $\rightarrow$ Lỗi được giữ nguyên, tiếp tục quy trình khắc phục.
     - Có ý kiến bất đồng $\rightarrow$ Chuyển trạng thái **Họp khiếu nại**.
  4. **Chủ trì họp khiếu nại:** Quản lý KSVH chủ trì họp, ghi nhận biên bản và đưa ra phán quyết cuối cùng (Giữ nguyên lỗi hoặc Chấp nhận khiếu nại).

### Giai đoạn 5: Khắc phục Lỗi Vi phạm & Nghiệm thu Kết quả
- **Người thực hiện:** Cửa hàng trưởng & Chuyên viên KSVH.
- **Thao tác:**
  1. Cửa hàng trưởng cập nhật Phương án khắc phục và tải lên Ảnh bằng chứng đã hoàn thành trước thời hạn quy định (M1: 7 ngày, M2: 5 ngày, M3: 3 ngày, M4: 1 ngày).
  2. Bấm **Nộp kết quả khắc phục**.
  3. Chuyên viên KSVH kiểm tra bằng chứng và nghiệm thu trên lỗi được giao. Nếu cần tái kiểm tra bằng phiếu `VERIFICATION`, người có quyền lập kế hoạch tạo và phân công phiếu cho chuyên viên:
     - **Nghiệm thu ĐẠT:** Lỗi được đóng (`CLOSED`).
     - **Nghiệm thu CHƯA ĐẠT:** Hệ thống tự động ghi nhận thêm 1 lần tần suất vi phạm và mở chu kỳ khắc phục mới.
  4. Nếu quá hạn khắc phục mà nhà hàng chưa hoàn thành, hệ thống tự động cộng +1 lần tần suất vi phạm.

### Giai đoạn 6: Báo cáo Thống kê & Phân tích Rủi ro
- **Người thực hiện:** Ban Giám đốc, Quản lý KSVH, Trưởng nhóm.
- **Tính năng:**
  1. **Báo cáo Tổng hợp tháng:** Xem tỷ lệ tuân thủ, số lỗi M1-M4, xuất file Excel tổng hợp.
  2. **Xếp hạng Nhà hàng:** Phân loại Xuất sắc, Tốt, Trung bình, Cần cải thiện.
  3. **Phân tích Pareto vi phạm:** Biểu đồ kết hợp cột và đường luỹ kế xác định 20% nguyên nhân gốc rễ gây ra 80% vi phạm.
  4. **Tiến độ Khắc phục & Năng suất Chuyên viên:** Giám sát thời gian hoàn thành, tỷ lệ đúng hạn.
  5. **Xuất PDF:**
     - Tải PDF Biên bản kiểm tra hoàn chỉnh kèm chữ ký số và hình ảnh.
     - Tải PDF Biên bản vi phạm đặc biệt nghiêm trọng M4 để trình Ban Giám đốc xử lý khẩn cấp.
  6. **Hồ sơ rủi ro Nhà hàng:** Xem lịch sử nâng/hạ mức của từng tiêu chí và ngày dự kiến được hạ mức.
  7. **Nhật ký hệ thống (Audit Log):** Tra cứu toàn bộ lịch sử các thao tác nhạy cảm trên hệ thống với đầy đủ thông tin IP, thời gian và dữ liệu chi tiết.

## 3. Nhóm Telegram

| Tên nhóm | Thành viên | Tin bot gửi |
|---|---|---|
| **KSVH Phân công** | Trưởng nhóm, Chuyên viên | 07:30, lịch kiểm tra trong ngày và phiếu trễ hạn. |
| **KSVH Phê duyệt** | Trưởng nhóm, Quản lý KSVH | Ngay khi có kế hoạch chờ duyệt, khiếu nại mới hoặc khiếu nại cần họp. |
| **KSVH Khắc phục** | OBM, Quản lý KSVH | 08:00, lỗi quá hạn và lỗi đến hạn ngày mai. Lỗi M4 báo ngay khi biên bản được nộp. |

Lỗi vừa quá hạn chỉ được báo một lần trong buổi sáng; tin riêng ghi luôn hạn khắc phục mới.

Cửa hàng trưởng nhận tin riêng nếu đã kết nối bot trong **Cài đặt thông báo → Telegram**. Ban Giám đốc nhận cảnh báo M4 trong app và qua email. Mở app để duyệt kế hoạch, phản hồi biên bản hoặc xử lý khiếu nại.

**Quản trị kết nối nhóm**

1. Tạo nhóm và thêm đúng thành viên theo bảng. Quản trị hệ thống mở **Quản trị hệ thống → Nhóm Telegram**.
2. Bấm **Kết nối** ở thẻ tương ứng. Quét QR hoặc bấm **Mở Telegram**, chọn nhóm và thêm bot. Mã được dùng một lần trong 10 phút.
3. Khi thẻ hiện **Đã kết nối**, bấm **Gửi thử** và kiểm tra tin xuất hiện đúng nhóm. Dùng **Ngắt kết nối** để dừng tin nhóm. Nếu Telegram đã xoá bot khỏi nhóm, kết nối lại từ app.
4. Xoá thành viên trực tiếp trong Telegram khi người đó chuyển bộ phận hoặc nghỉ việc.
