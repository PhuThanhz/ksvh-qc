package vn.ksvh.qc.notification.telegram;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;

/** Mã kết nối dùng một lần (chỉ lưu SHA-256). Tạo mã mới thì mã cũ hết hiệu lực. */
@Entity
@Table(name = "telegram_link_codes")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class TelegramLinkCode {

    @Id
    @Column(name = "user_id")
    private Long userId;

    @Column(name = "code_hash", nullable = false, unique = true, length = 64)
    private String codeHash;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    TelegramLinkCode(Long userId, String codeHash, Instant expiresAt) {
        this.userId = userId;
        renew(codeHash, expiresAt);
    }

    void renew(String codeHash, Instant expiresAt) {
        this.codeHash = codeHash;
        this.expiresAt = expiresAt;
    }
}
