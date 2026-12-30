package vn.ksvh.qc.notification.telegram;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;

/** Tài khoản Telegram của một người dùng. Có dòng = đang nhận thông báo. */
@Entity
@Table(name = "telegram_links")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class TelegramLink {

    @Id
    @Column(name = "user_id")
    private Long userId;

    @Column(name = "chat_id", nullable = false, unique = true)
    private Long chatId;

    @Column(name = "display_name", length = 150)
    private String displayName;

    @Column(name = "linked_at", nullable = false)
    private Instant linkedAt;

    @Column(name = "last_success_at")
    private Instant lastSuccessAt;

    TelegramLink(Long userId, Long chatId, String displayName, Instant now) {
        this.userId = userId;
        relink(chatId, displayName, now);
    }

    void relink(Long chatId, String displayName, Instant now) {
        this.chatId = chatId;
        this.displayName = displayName;
        this.linkedAt = now;
    }

    void markSuccess(Instant now) {
        lastSuccessAt = now;
    }
}
