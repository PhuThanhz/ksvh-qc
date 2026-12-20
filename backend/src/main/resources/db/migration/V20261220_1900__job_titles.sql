-- Danh mục chức danh (docs/DOMAIN_SPEC.md §3, danh mục 3): mã, tên, vai trò gợi ý khi tạo tài khoản.
-- Vai trò chỉ là gợi ý trên giao diện; quyền thật vẫn theo vai trò gán cho tài khoản.
CREATE TABLE job_titles
(
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code            VARCHAR(30)  NOT NULL,
    name            VARCHAR(150) NOT NULL,
    default_role_id BIGINT REFERENCES roles (id) ON DELETE SET NULL,
    active          BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    created_by      BIGINT REFERENCES users (id) ON DELETE SET NULL,
    updated_by      BIGINT REFERENCES users (id) ON DELETE SET NULL
);
CREATE UNIQUE INDEX uq_job_titles_code ON job_titles (lower(code));
CREATE UNIQUE INDEX uq_job_titles_name ON job_titles (lower(name));
CREATE INDEX idx_job_titles_default_role_id ON job_titles (default_role_id);
COMMENT ON TABLE job_titles IS 'Danh mục chức danh của nhân viên';
COMMENT ON COLUMN job_titles.default_role_id IS 'Vai trò gợi ý khi tạo tài khoản cho nhân viên có chức danh này (không tự cấp quyền)';

ALTER TABLE employees ADD COLUMN job_title_id BIGINT REFERENCES job_titles (id) ON DELETE RESTRICT;
CREATE INDEX idx_employees_job_title_id ON employees (job_title_id);
COMMENT ON COLUMN employees.job_title_id IS 'Chức danh trong danh mục';
COMMENT ON COLUMN employees.job_title IS 'Chức danh gõ tay trước khi có danh mục; chỉ dùng khi job_title_id trống, xoá khi chọn chức danh từ danh mục';
