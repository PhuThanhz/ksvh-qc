-- Bổ sung hạn hoàn thành riêng cho từng nhà hàng trong bảng phân công kế hoạch
ALTER TABLE inspection_plan_assignments ADD COLUMN IF NOT EXISTS deadline DATE;

COMMENT ON COLUMN inspection_plan_assignments.deadline IS
    'Hạn hoàn thành riêng cho từng dòng phân công trong kế hoạch; null = dùng hạn của kế hoạch (inspection_plans.end_date)';
