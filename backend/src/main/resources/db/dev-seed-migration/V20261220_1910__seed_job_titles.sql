-- CHỈ DEV (db/dev-seed-migration): vài chức danh mẫu và gắn cho nhân viên mẫu có chức danh gõ tay khớp rõ ràng.
-- Nhân viên không khớp giữ nguyên chữ gõ tay để thử việc gom dần về danh mục.
INSERT INTO job_titles (code, name, default_role_id)
SELECT v.code, v.name, r.id
FROM (VALUES ('CHT', 'Cửa hàng trưởng', 'STORE_MANAGER'),
             ('OBM', 'Giám sát vận hành (OBM)', 'OBM'),
             ('CV-KSVH', 'Chuyên viên KSVH', 'KSVH_INSPECTOR'),
             ('TN-KSVH', 'Trưởng nhóm KSVH', 'KSVH_LEAD'),
             ('GD', 'Giám đốc', 'EXECUTIVE'),
             ('BT', 'Bếp trưởng', NULL)) AS v(code, name, role_code)
         LEFT JOIN roles r ON r.code = v.role_code
ON CONFLICT DO NOTHING;

UPDATE employees e
SET job_title_id = t.id
FROM (VALUES ('CHT', 'Cửa hàng trưởng%'),
             ('OBM', 'Giám sát Vận hành%OBM%'),
             ('CV-KSVH', 'Chuyên viên KSVH%'),
             ('CV-KSVH', 'Chuyên viên Kiểm soát%'),
             ('TN-KSVH', 'Trưởng nhóm KSVH%'),
             ('TN-KSVH', 'Trưởng nhóm Kiểm Soát Vận Hành%'),
             ('GD', 'Giám đốc%'),
             ('BT', 'Bếp trưởng%')) AS m(code, pattern)
         JOIN job_titles t ON t.code = m.code
WHERE e.job_title_id IS NULL AND e.job_title ILIKE m.pattern;
