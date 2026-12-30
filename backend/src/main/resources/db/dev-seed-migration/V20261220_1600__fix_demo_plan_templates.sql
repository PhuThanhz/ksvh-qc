-- ============================================================================
-- V20261220_1600__fix_demo_plan_templates.sql  (CHỈ DEV – db/dev-seed-migration)
-- V20261206_1100 xoay vòng mẫu phiếu mà không xét công ty, nên kế hoạch mẫu chờ duyệt có dòng dùng
-- mẫu của công ty khác và không duyệt được. Đổi các dòng đó sang mẫu dùng chung còn tiêu chí.
-- Chỉ đụng kế hoạch mẫu KH-DEMO-* chưa duyệt, dòng chưa có phiếu.
-- ============================================================================
UPDATE inspection_plan_assignments a
SET template_id = shared.id, updated_at = now()
FROM inspection_plans p, org_units o, inspection_templates t,
     (SELECT s.id
      FROM inspection_templates s
      WHERE s.active AND s.company_id IS NULL
        AND EXISTS (SELECT 1 FROM template_criteria i
                    JOIN criteria c ON c.id = i.criterion_id AND c.active
                    WHERE i.template_id = s.id)
      ORDER BY s.id
      LIMIT 1) shared
WHERE p.id = a.plan_id AND o.id = a.restaurant_id AND t.id = a.template_id
  AND p.plan_code LIKE 'KH-DEMO-%' AND p.status <> 'APPROVED'
  AND a.inspection_id IS NULL
  AND t.company_id IS NOT NULL AND t.company_id <> o.company_id;
