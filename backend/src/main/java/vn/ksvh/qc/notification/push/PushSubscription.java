package vn.ksvh.qc.notification.push;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;

/** Một thiết bị/trình duyệt đã bật thông báo đẩy. */
@Entity
@Table(name = "push_subscriptions")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PushSubscription {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(nullable = false, unique = true, columnDefinition = "TEXT")
    private String endpoint;

    @Column(nullable = false, length = 128)
    private String p256dh;

    @Column(nullable = false, length = 64)
    private String auth;

    @Column(name = "user_agent")
    private String userAgent;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "last_success_at")
    private Instant lastSuccessAt;

    @Column(name = "failure_count", nullable = false)
    private int failureCount;

    PushSubscription(Long userId, String endpoint, String p256dh, String auth, String userAgent, Instant now) {
        this.endpoint = endpoint;
        reassign(userId, p256dh, auth, userAgent, now);
    }

    /** Cùng trình duyệt đăng ký lại (hoặc người khác đăng nhập trên máy dùng chung). */
    void reassign(Long userId, String p256dh, String auth, String userAgent, Instant now) {
        this.userId = userId;
        this.p256dh = p256dh;
        this.auth = auth;
        this.userAgent = userAgent;
        this.createdAt = now;
        this.failureCount = 0;
    }

    void markSuccess(Instant now) {
        lastSuccessAt = now;
        failureCount = 0;
    }

    void markFailure() {
        failureCount++;
    }
}
