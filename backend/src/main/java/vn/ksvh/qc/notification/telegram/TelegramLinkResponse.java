package vn.ksvh.qc.notification.telegram;

import java.time.Instant;

/** url: mở bot kèm mã kết nối dùng một lần. */
public record TelegramLinkResponse(String url, Instant expiresAt) {}
