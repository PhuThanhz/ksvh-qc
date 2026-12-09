package vn.ksvh.qc.auth.domain;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;

/** Mã 6 số đặt lại mật khẩu (chỉ lưu SHA-256). Lưu userId, không quan hệ JPA tới module user. */
@Entity
@Table(name = "password_reset_codes")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PasswordResetCode {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "code_hash", nullable = false, length = 64)
    private String codeHash;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(nullable = false)
    private int attempts;

    @Column(name = "used_at")
    private Instant usedAt;

    @Column(name = "revoked_at")
    private Instant revokedAt;

    @Column(name = "request_ip", length = 45)
    private String requestIp;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    public PasswordResetCode(Long userId, String codeHash, Instant expiresAt, String requestIp, Instant createdAt) {
        this.userId = userId;
        this.codeHash = codeHash;
        this.expiresAt = expiresAt;
        this.requestIp = requestIp;
        this.createdAt = createdAt;
    }

    public boolean usable(Instant now) {
        return usedAt == null && revokedAt == null && now.isBefore(expiresAt);
    }

    /** Ghi nhận một lần nhập sai; đạt ngưỡng thì huỷ mã. */
    public void recordFailure(int maxAttempts, Instant now) {
        attempts++;
        if (attempts >= maxAttempts) {
            revokedAt = now;
        }
    }

    public void markUsed(Instant now) {
        usedAt = now;
    }
}
