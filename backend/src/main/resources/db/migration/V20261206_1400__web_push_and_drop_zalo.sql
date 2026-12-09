-- Thông báo đẩy (Web Push) miễn phí qua trình duyệt, và bỏ kênh Zalo (tốn phí).

CREATE TABLE push_subscriptions
(
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id         BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    endpoint        TEXT        NOT NULL UNIQUE,
    p256dh          VARCHAR(128) NOT NULL,
    auth            VARCHAR(64) NOT NULL,
    user_agent      VARCHAR(255),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    last_success_at TIMESTAMPTZ,
    failure_count   INT         NOT NULL DEFAULT 0 CHECK (failure_count >= 0)
);
CREATE INDEX idx_push_subscriptions_user ON push_subscriptions (user_id, created_at);
COMMENT ON TABLE push_subscriptions IS 'Thiết bị/trình duyệt đã bật thông báo đẩy; endpoint do dịch vụ push của trình duyệt cấp';
COMMENT ON COLUMN push_subscriptions.p256dh IS 'Khoá công khai P-256 của trình duyệt (base64url) để mã hoá nội dung';
COMMENT ON COLUMN push_subscriptions.auth IS 'Bí mật xác thực 16 byte của trình duyệt (base64url)';

ALTER TABLE user_notification_preferences ADD COLUMN push_enabled BOOLEAN NOT NULL DEFAULT true;
COMMENT ON COLUMN user_notification_preferences.push_enabled IS 'Nhận thông báo đẩy trên các thiết bị đã bật';

-- Bỏ Zalo: lịch sử gửi kênh ZALO trong notification_dispatches giữ nguyên.
ALTER TABLE user_notification_preferences DROP COLUMN zalo_enabled;
ALTER TABLE user_notification_preferences DROP COLUMN custom_phone;
