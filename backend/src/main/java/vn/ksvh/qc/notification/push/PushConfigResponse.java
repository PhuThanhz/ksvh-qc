package vn.ksvh.qc.notification.push;

/** enabled = máy chủ đã cấu hình khoá VAPID; publicKey dùng làm applicationServerKey khi đăng ký. */
public record PushConfigResponse(boolean enabled, String publicKey) {
}
