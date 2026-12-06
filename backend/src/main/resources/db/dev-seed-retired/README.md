# Migration dữ liệu mẫu đã ngừng dùng

Thư mục này **không** nằm trong `spring.flyway.locations`, Flyway không quét.

| File | Lý do | Thay bằng |
|---|---|---|
| `V20261120_2100__seed_massive_enterprise_rich_data.sql` | Gán cứng ID lỗi 250–281 → lỗi khoá ngoại trên DB mới | `db/dev-seed-migration/V20261206_1000__reseed_findings_by_dynamic_ids.sql` |

- DB dev đã chạy file này: Flyway coi là migration "missing" và bỏ qua (`ignore-migration-patterns: "*:missing"` trong `application-dev.yml`).
- Giữ nguyên nội dung, **không sửa**: để đối chiếu checksum khi cần `flyway repair`.
