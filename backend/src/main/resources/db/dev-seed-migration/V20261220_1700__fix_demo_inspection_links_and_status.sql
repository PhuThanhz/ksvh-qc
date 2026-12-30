-- ============================================================================
-- V20261220_1700__fix_demo_inspection_links_and_status.sql  (CHỈ DEV – db/dev-seed-migration)
-- Dữ liệu mẫu có trạng thái mà luồng thật không bao giờ tạo ra:
--   1. V20261206_1100 gắn đại biên bản đã xong của nhà hàng khác vào kế hoạch mẫu KH-DEMO-*.
--   2. Phiếu COMPLETED khi còn lỗi chưa xử lý xong; phiếu AWAITING_ACK (chỉ dành cho phiếu không lỗi) lại có lỗi.
-- Quy tắc đúng (DOMAIN_SPEC §5.2): có lỗi → SUBMITTED; mọi lỗi CLOSED / DISMISSED → COMPLETED.
-- ============================================================================

-- 1. Gỡ biên bản không thuộc nhà hàng của dòng phân công
UPDATE inspection_plan_assignments a
SET inspection_id = NULL, updated_at = now()
FROM inspection_plans p, inspections i
WHERE p.id = a.plan_id AND i.id = a.inspection_id
  AND p.plan_code LIKE 'KH-DEMO-%'
  AND i.restaurant_id <> a.restaurant_id;

-- 2a. Còn lỗi chưa xong → quay về "Đã nộp"
UPDATE inspections i
SET status = 'SUBMITTED', completed_at = NULL, acknowledged_at = NULL, acknowledged_by = NULL, updated_at = now()
WHERE i.status IN ('COMPLETED', 'AWAITING_ACK') AND i.inspection_type <> 'VERIFICATION'
  AND EXISTS (SELECT 1 FROM findings f WHERE f.inspection_id = i.id AND f.status NOT IN ('CLOSED', 'DISMISSED'));

-- 2b. Có lỗi và đã xong hết → "Hoàn thành", lấy lúc lỗi cuối cùng được đóng
UPDATE inspections i
SET status = 'COMPLETED', completed_at = coalesce(i.completed_at, x.last_closed, i.submitted_at), updated_at = now()
FROM (SELECT f.inspection_id, max(f.verified_at) AS last_closed FROM findings f GROUP BY f.inspection_id) x
WHERE x.inspection_id = i.id AND i.status = 'AWAITING_ACK' AND i.inspection_type <> 'VERIFICATION';
