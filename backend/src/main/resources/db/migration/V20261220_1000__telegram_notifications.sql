-- Kênh thông báo Telegram: mỗi người tự kết nối tài khoản Telegram của mình với bot của hệ thống.

CREATE TABLE telegram_links
(
    user_id         BIGINT PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    chat_id         BIGINT       NOT NULL UNIQUE,
    display_name    VARCHAR(150),
    linked_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    last_success_at TIMESTAMPTZ
);
COMMENT ON TABLE telegram_links IS 'Tài khoản Telegram đã kết nối để nhận thông báo; có dòng = đang nhận, ngắt kết nối = xoá dòng';
COMMENT ON COLUMN telegram_links.chat_id IS 'Mã cuộc trò chuyện riêng với bot, do Telegram cấp';

CREATE TABLE telegram_link_codes
(
    user_id    BIGINT PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    code_hash  VARCHAR(64) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL
);
COMMENT ON TABLE telegram_link_codes IS 'Mã kết nối dùng một lần; chỉ lưu SHA-256, mỗi người tối đa một mã còn hiệu lực';
