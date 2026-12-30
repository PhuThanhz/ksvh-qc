package vn.ksvh.qc.notification.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "notifications")
@Getter
@Setter
@NoArgsConstructor
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 50)
    private NotificationType type;

    @Column(nullable = false, length = 255)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String body;

    @Column(length = 255)
    private String link;

    @Column(name = "read_at")
    private Instant readAt;

    /** Giờ của sự kiện mới nhất: gộp thêm tin thì cập nhật lại để thông báo nổi lên đầu danh sách. */
    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    public Notification(Long userId, NotificationType type, String title, String body, String link) {
        this.userId = userId;
        this.type = type;
        this.title = title;
        this.body = body;
        this.link = link;
        this.createdAt = Instant.now();
    }
}
