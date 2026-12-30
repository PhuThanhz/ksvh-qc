package vn.ksvh.qc.notification.telegram;

/** available: máy chủ đã cấu hình bot. displayName: tên tài khoản Telegram đang kết nối. */
public record TelegramStatusResponse(boolean available, boolean connected, String displayName) {}
