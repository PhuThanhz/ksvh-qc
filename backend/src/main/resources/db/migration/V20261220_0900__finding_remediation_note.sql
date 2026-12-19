-- Gộp luồng khắc phục thành một bước: Cửa hàng trưởng đánh dấu đã khắc phục kèm bằng chứng + ghi chú.
-- Cột remediation_plan / remediation_target_date giữ lại cho dữ liệu cũ (không còn ghi mới).
ALTER TABLE findings ADD COLUMN remediation_note text;
