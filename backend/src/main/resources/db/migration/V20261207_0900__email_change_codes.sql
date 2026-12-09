-- Người dùng tự đổi email trong Hồ sơ cá nhân: mã 6 số gửi tới email MỚI, nhập đúng mới lưu.

CREATE TABLE email_change_codes
(
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id    BIGINT       NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    new_email  VARCHAR(254) NOT NULL,
    code_hash  VARCHAR(64)  NOT NULL,
    expires_at TIMESTAMPTZ  NOT NULL,
    attempts   INT          NOT NULL DEFAULT 0 CHECK (attempts >= 0),
    used_at    TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_email_change_codes_user_created ON email_change_codes (user_id, created_at DESC);
COMMENT ON TABLE email_change_codes IS 'Mã xác minh email mới khi người dùng tự đổi email (chỉ lưu SHA-256), hết hạn 10 phút, tối đa 5 lần nhập sai';
COMMENT ON COLUMN email_change_codes.revoked_at IS 'Bị huỷ do có mã mới hơn hoặc nhập sai quá số lần cho phép';
