-- Email người dùng (tuỳ chọn) để tự đặt lại mật khẩu khi quên, và bảng mã xác nhận đặt lại mật khẩu.

ALTER TABLE users ADD COLUMN email VARCHAR(254);
-- Một email chỉ thuộc một tài khoản (không phân biệt hoa thường); cho phép nhiều tài khoản chưa có email.
CREATE UNIQUE INDEX uq_users_email_lower ON users (lower(email)) WHERE email IS NOT NULL;
COMMENT ON COLUMN users.email IS 'Email nhận mã đặt lại mật khẩu; null = chưa khai báo (chỉ Quản trị đặt lại được)';

CREATE TABLE password_reset_codes
(
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id    BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    code_hash  VARCHAR(64) NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    attempts   INT         NOT NULL DEFAULT 0 CHECK (attempts >= 0),
    used_at    TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ,
    request_ip VARCHAR(45),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_password_reset_codes_user_created ON password_reset_codes (user_id, created_at DESC);
COMMENT ON TABLE password_reset_codes IS 'Mã 6 số đặt lại mật khẩu gửi qua email (chỉ lưu SHA-256), hết hạn sau 10 phút, tối đa 5 lần nhập sai';
COMMENT ON COLUMN password_reset_codes.revoked_at IS 'Bị huỷ do có mã mới hơn hoặc nhập sai quá số lần cho phép';
