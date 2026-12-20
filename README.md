# KSVH QC – Phần mềm Kiểm soát Vận hành & Quản trị Chất lượng

Hệ thống số hoá và chuẩn hoá toàn diện quy trình Kiểm soát Vận hành (KSVH QC): quản lý trên **dashboard web máy tính**, nhân viên **chấm điểm hiện trường bằng điện thoại di động** (GPS check-in, chụp ảnh đóng dấu vị trí thời gian thực, lưu nháp ngoại tuyến, quy trình khiếu nại hội đồng thẩm định, nghiệm thu kết quả khắc phục, xuất Excel & PDF).

---

## Cấu trúc Dự án
| Thư mục / Tệp | Nội dung |
|---|---|
| `backend/` | Java 21 + Spring Boot 4 (Spring Modulith, Maven, PostgreSQL 17, Flyway, MinIO S3, OpenPDF, Apache POI) |
| `frontend/` | React 19 + TypeScript + Vite + Ant Design (Web Desktop) & Ant Design Mobile (Web Responsive) |
| `docs/` | Tài liệu kiến trúc, nghiệp vụ, lộ trình phát triển và sổ tay người dùng |
| `scripts/` | Script sao lưu (`backup.sh`) và phục hồi dữ liệu (`restore.sh`) tự động |
| `docker-compose.yml` | Khởi chạy toàn bộ hệ thống bằng Docker chỉ với 1 lệnh |

---

## Tài liệu Dự án
- [Sổ tay Hướng dẫn Sử dụng (8 vai trò)](docs/USER_MANUAL.md)
- [Hướng dẫn Triển khai Production (Docker & Bảo mật)](docs/DEPLOYMENT_GUIDE.md)
- [Lộ trình Hoàn thiện & Trạng thái Tính năng](docs/ROADMAP.md)
- [Đặc tả Nghiệp vụ KSVH](docs/DOMAIN_SPEC.md)
- [Công nghệ & Tech Stack](docs/TECH_STACK.md)

---

## Triển khai Nhanh bằng Docker Compose (Khuyên dùng)
```bash
# 1. Sao chép file cấu hình môi trường
cp .env.example .env

# 2. Khởi chạy toàn bộ hệ thống (PostgreSQL, MinIO, Backend, Frontend Nginx)
docker compose up -d --build

# 3. Truy cập ứng dụng:
# - Giao diện Web: http://localhost (hoặc domain cấu hình)
# - API Backend: http://localhost:8088
# - MinIO S3 Console: http://localhost:9001
```

---

## Hướng dẫn Triển khai Production & Bảo mật

### 1. Biến môi trường bắt buộc (Không dùng giá trị mặc định khi chạy thật)
Thiết lập trong file `.env` hoặc secret manager của máy chủ:
- `JWT_SECRET`: Chuỗi bí mật ngẫu nhiên tối thiểu 32 ký tự (HS256).
- `SPRING_DATASOURCE_PASSWORD`: Mật khẩu người dùng PostgreSQL thật.
- `S3_ACCESS_KEY` & `S3_SECRET_KEY`: Khóa truy cập kho lưu trữ ảnh/video S3/MinIO.
- `CORS_ALLOWED_ORIGINS`: Danh sách domain thật được phép gọi API (ví dụ: `https://qc.example.com,https://m.qc.example.com`).

### Gửi email (mã "Quên mật khẩu" và thông báo email)
Nhân viên tự lấy lại mật khẩu ở trang đăng nhập bằng mã 6 số gửi tới **email khai báo trong tài khoản** (Quản trị nhập ở *Tài khoản người dùng*). Cấu hình SMTP bằng biến môi trường, không ghi vào file trong repo:
- `SPRING_MAIL_HOST`, `SPRING_MAIL_PORT` (thường `587`), `SPRING_MAIL_USERNAME`, `SPRING_MAIL_PASSWORD`
- `SPRING_MAIL_PROPERTIES_MAIL_SMTP_AUTH=true`, `SPRING_MAIL_PROPERTIES_MAIL_SMTP_STARTTLS_ENABLE=true`
- `APP_NOTIFICATION_MAIL_ENABLED=true`, `APP_NOTIFICATION_MAIL_FROM_ADDRESS` (địa chỉ gửi), `APP_NOTIFICATION_MAIL_FROM_NAME`

Ví dụ Gmail: host `smtp.gmail.com`, port `587`, username là địa chỉ Gmail, password là **App Password** (không phải mật khẩu đăng nhập Gmail).
Chưa cấu hình (mặc định ở dev): không gửi mail; riêng profile `dev` ghi mã ra log backend (dòng `[DEV - MAIL TẮT]`) để thử.

### Thông báo đẩy trên điện thoại/máy tính (Web Push – miễn phí)
Hiện thông báo trên màn hình khoá cả khi đã đóng app (Chrome/Edge/Firefox; iPhone/iPad iOS 16.4+ sau khi "Thêm vào Màn hình chính"). Mỗi người tự bật trong **Chuông → Cài đặt kênh nhận thông báo → Thông báo trên thiết bị này**.
- Sinh cặp khoá một lần: `jshell scripts/generate-vapid-keys.jsh`
- Đặt biến môi trường: `APP_PUSH_VAPID_PUBLIC_KEY`, `APP_PUSH_VAPID_PRIVATE_KEY`, `APP_PUSH_VAPID_SUBJECT` (vd. `mailto:it@congty.vn`). Thiếu khoá → tắt push, email và chuông trong app vẫn chạy.
- Giữ nguyên khoá giữa các lần triển khai; đổi khoá thì mọi thiết bị phải bật lại.
- Cần HTTPS với **chứng chỉ hợp lệ** (service worker không chạy với chứng chỉ tự ký của `npm run dev`). Thử trên máy dev: `npm run dev:http` rồi mở `http://localhost:5273` bằng Chrome.

### Thông báo Telegram (miễn phí)
Mỗi người tự kết nối trong **Cài đặt thông báo → Telegram → Kết nối**: app mở bot, bấm **Start** là xong. Nhắn `/stop` cho bot hoặc bấm **Ngắt kết nối** để ngừng.
- Tạo bot một lần: nhắn `/newbot` cho **@BotFather** trên Telegram, đặt tên, nhận token và tên bot (kết thúc bằng `bot`).
- Đặt biến môi trường: `APP_TELEGRAM_BOT_TOKEN`, `APP_TELEGRAM_BOT_USERNAME`. Thiếu một trong hai → tắt kênh này, các kênh khác vẫn chạy. Token là bí mật, không commit; lộ thì nhắn `/revoke` cho @BotFather.
- Máy chủ phải gọi ra được `api.telegram.org`; không cần mở cổng vào. Mỗi bot chỉ một backend đọc tin: dùng bot riêng cho dev và chạy thật, và nếu chạy nhiều bản backend thì đặt `APP_TELEGRAM_POLLING=false` ở các bản còn lại.
- Nút "Mở trong KSVH QC" trong tin chỉ hiện khi `APP_CLIENT_URL` là địa chỉ `https` thật (Telegram không nhận `localhost`).

### 2. Thiết lập sau lần triển khai đầu tiên
- **Đổi mật khẩu tài khoản Quản trị (`admin`) ngay lập tức**: Đăng nhập tài khoản `admin` và đổi mật khẩu từ `Admin@123` sang mật khẩu mạnh mới.
- **Bật sao lưu tự động (Cron job)**: Thiết lập cron chạy `./scripts/backup.sh` hàng ngày vào 02:00 sáng.
- **Kiểm tra cơ chế bảo mật tự động**:
  - Tự động khoá tạm 15 phút nếu nhập sai mật khẩu quá 5 lần liên tiếp (chống tấn công vét cạn / brute-force).
  - Tự động gắn các HTTP Security Headers: `HSTS`, `Content-Security-Policy (CSP)`, `Referrer-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`.
  - Access token chỉ lưu trong RAM trình duyệt; Refresh token bảo vệ bằng cookie `HttpOnly`, `SameSite=Strict` và cờ `Secure`.

---

## Chạy Môi trường Phát triển (Dev)
### Yêu cầu
- Java 21 (JDK), Node.js 20+, PostgreSQL 17.
- MinIO (chụp ảnh): `docker compose up -d minio minio-init`.

### Khởi động
```bash
# 1. Tạo database (chỉ cần chạy một lần)
psql -h localhost -U postgres -d postgres -c "CREATE DATABASE ksvh_qc;"

# 2. Khởi động Backend – cổng 8088 (Flyway tự động chạy migration)
cd backend && ./mvnw spring-boot:run

# 3. Khởi động Frontend – cổng 5273
cd frontend && npm install && npm run dev:http
```

### 8 Tài khoản Thử nghiệm (Môi trường Dev)
Mật khẩu mặc định: `<TênVaiTrò>@123` (ví dụ `Admin@123`, `Lead@123`, `Inspector@123`).

> [!NOTE]
> Các tài khoản thử nghiệm trên máy dev chỉ được tạo tự động khi username chưa tồn tại trong cơ sở dữ liệu (`DataInitializer.java`). Do đó, nếu thay đổi vai trò hoặc cấu hình trong `application-dev.yml`, hệ thống sẽ không tự động ghi đè dữ liệu user đã có; muốn cập nhật lại toàn bộ tài khoản thử nghiệm, cần reset cơ sở dữ liệu hoặc cập nhật trực tiếp qua API quản trị người dùng.
| Username | Vai trò | Chức năng chính |
|---|---|---|
| `admin` | SYSTEM_ADMIN | Quản trị tài khoản, phân quyền, xem nhật ký kiểm toán |
| `bizadmin` | BUSINESS_ADMIN | Quản lý danh mục công ty, nhà hàng, nhân viên |
| `lead` | KSVH_LEAD | Lập kế hoạch kiểm tra tháng, phân công, danh mục tiêu chí |
| `manager` | KSVH_MANAGER | Duyệt kế hoạch, chủ trì họp khiếu nại, giám sát hồ sơ rủi ro |
| `inspector` | KSVH_INSPECTOR | Check-in GPS, chấm điểm hiện trường, nghiệm thu khắc phục |
| `store` | STORE_MANAGER | Ký biên bản, khiếu nại lỗi (24h), nộp bằng chứng khắc phục |
| `obm` | OBM | Tham gia hội đồng khiếu nại, đôn đốc khu vực |
| `executive` | EXECUTIVE | Bảng điều hành tổng hợp, nhận cảnh báo M4, phân tích Pareto |

---

## Sao lưu & Phục hồi Dữ liệu
```bash
# Sao lưu cơ sở dữ liệu PostgreSQL và MinIO Media
./scripts/backup.sh

# Phục hồi dữ liệu từ bản sao lưu
./scripts/restore.sh ./backups/ksvh_qc_db_YYYYMMDD_HHMMSS.sql.gz ./backups/minio_media_YYYYMMDD_HHMMSS.tar.gz
```

---

## Kiểm tra Chất lượng Mã nguồn (CI/CD)
```bash
# 1. Kiểm tra Backend (100 tests pass + Spring Modulith compliant)
cd backend && ./mvnw test

# 2. Kiểm tra Frontend (TypeScript typecheck + Oxlint + Vite build)
cd frontend && npm run typecheck && npm run lint && npm run build
```
