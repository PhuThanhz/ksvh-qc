-- ====================================================================
-- LOẠI THÔNG BÁO RIÊNG CHO NHẮC LỊCH 07:30
-- Job nhắc lịch sáng trước đây dùng chung loại INSPECTION_ASSIGNED; nay tách thành DAILY_SCHEDULE_REMINDER
-- để giao diện/thống kê phân biệt "được giao phiếu" với "lịch kiểm tra hôm nay". Dữ liệu cũ giữ nguyên.
-- ====================================================================

ALTER TABLE notifications DROP CONSTRAINT IF EXISTS chk_notifications_type;

ALTER TABLE notifications
    ADD CONSTRAINT chk_notifications_type CHECK (type IN (
        'PLAN_SUBMITTED', 'PLAN_APPROVED', 'PLAN_REJECTED', 'INSPECTION_ASSIGNED', 'DAILY_SCHEDULE_REMINDER',
        'INSPECTION_SUBMITTED', 'FINDING_APPEALED', 'APPEAL_MEETING_REQUIRED', 'FINDING_APPEAL_CONCLUDED',
        'REMEDIATION_SUBMITTED', 'FINDING_VERIFIED', 'FINDING_REMINDER_DUE', 'FINDING_OVERDUE', 'FINDING_M4_ALERT',
        'SYSTEM'));
