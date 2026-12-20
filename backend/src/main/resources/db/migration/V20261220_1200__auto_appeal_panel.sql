-- Hệ thống tự chọn OBM + Trưởng nhóm KSVH xét khiếu nại; Trưởng nhóm / Quản lý KSVH mời thêm người.
-- Thay quyết định 15/12/2026 (Trưởng nhóm không thẩm định) – chốt với người dùng 20/12/2026.

INSERT INTO role_permissions (role_id, permission)
SELECT r.id, p.permission
FROM roles r
         CROSS JOIN (VALUES ('finding:review-appeal'), ('finding:assign-reviewers')) AS p(permission)
WHERE (r.code = 'KSVH_LEAD' OR (r.code = 'KSVH_MANAGER' AND p.permission = 'finding:assign-reviewers'))
  AND NOT EXISTS (SELECT 1 FROM role_permissions rp WHERE rp.role_id = r.id AND rp.permission = p.permission);

ALTER TABLE finding_events DROP CONSTRAINT IF EXISTS finding_events_action_check;
ALTER TABLE finding_events ADD CONSTRAINT finding_events_action_check CHECK (action IN (
    'CREATED', 'CONFIRMED', 'APPEALED', 'APPEAL_REVIEWERS_ADDED', 'APPEAL_REVIEWED', 'APPEAL_MEETING',
    'APPEAL_UPHELD', 'APPEAL_DISMISSED',
    'REMEDIATION_PLANNED', 'REMEDIATION_SUBMITTED', 'VERIFY_PASSED', 'VERIFY_FAILED', 'OVERDUE'
));
