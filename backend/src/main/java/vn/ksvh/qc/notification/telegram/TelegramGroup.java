package vn.ksvh.qc.notification.telegram;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "telegram_groups")
@Getter
class TelegramGroup {

    @Id
    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private TelegramGroupPurpose purpose;

    private Long chatId;
    private String title;

    @Column(length = 64)
    private String codeHash;

    private Instant codeExpiresAt;
    private Long linkedBy;
    private Instant linkedAt;
    private Instant lastSuccessAt;
    private UUID bindingId;
    private boolean botRemoved;

    void issueCode(String hash, Instant expiresAt, Long userId) {
        codeHash = hash;
        codeExpiresAt = expiresAt;
        linkedBy = userId;
    }

    void connect(Long id, String chatTitle, Instant now) {
        migrate(id, chatTitle);
        bindingId = UUID.randomUUID();
        linkedAt = now;
        lastSuccessAt = null;
        botRemoved = false;
        codeHash = null;
        codeExpiresAt = null;
    }

    void migrate(Long id, String chatTitle) {
        chatId = id;
        rename(chatTitle);
    }

    void rename(String chatTitle) {
        if (chatTitle != null && !chatTitle.isBlank()) {
            title = chatTitle;
        }
    }

    void markSuccess(Instant now) {
        lastSuccessAt = now;
    }

    void disconnect(boolean removed) {
        chatId = null;
        bindingId = null;
        codeHash = null;
        codeExpiresAt = null;
        linkedBy = null;
        linkedAt = null;
        botRemoved = removed;
        if (!removed) {
            title = null;
            lastSuccessAt = null;
        }
    }
}
