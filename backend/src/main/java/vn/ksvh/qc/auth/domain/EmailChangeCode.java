package vn.ksvh.qc.auth.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;

/** Mã 6 số xác minh email mới (chỉ lưu SHA-256). Email chỉ được lưu vào tài khoản khi nhập đúng mã. */
@Entity
@Table(name = "email_change_codes")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class EmailChangeCode {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "new_email", nullable = false, length = 254)
    private String newEmail;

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

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    public EmailChangeCode(Long userId, String newEmail, String codeHash, Instant expiresAt, Instant createdAt) {
        this.userId = userId;
        this.newEmail = newEmail;
        this.codeHash = codeHash;
        this.expiresAt = expiresAt;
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
