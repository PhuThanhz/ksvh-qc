package vn.ksvh.qc.notification.push;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Khoá VAPID (base64url): publicKey = điểm P-256 không nén 65 byte, privateKey = số bí mật 32 byte.
 * Sinh bằng scripts/generate-vapid-keys.jsh. Thiếu khoá → tắt thông báo đẩy.
 * subject: "mailto:..." hoặc URL trang web để dịch vụ push liên hệ khi có sự cố.
 */
@ConfigurationProperties(prefix = "app.push.vapid")
public record PushProperties(String publicKey, String privateKey, String subject) {

    public boolean configured() {
        return publicKey != null && !publicKey.isBlank() && privateKey != null && !privateKey.isBlank();
    }

    public String subjectOrDefault() {
        return subject == null || subject.isBlank() ? "mailto:noreply@ksvh.vn" : subject;
    }
}
