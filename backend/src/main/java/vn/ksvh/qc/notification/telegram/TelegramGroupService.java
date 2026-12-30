package vn.ksvh.qc.notification.telegram;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.ksvh.qc.shared.error.BusinessException;
import vn.ksvh.qc.shared.error.ErrorCode;
import vn.ksvh.qc.shared.util.TokenHashing;

import java.io.IOException;
import java.time.Clock;
import java.time.Duration;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
class TelegramGroupService {

    private static final Duration CODE_TTL = Duration.ofMinutes(10);

    enum Delivery { SENT, DISCONNECTED, FAILED }

    private final TelegramGroupRepository groups;
    private final TelegramProperties properties;
    private final TelegramClient client;
    private final TelegramMessageFormatter formatter;
    private final Clock clock;

    @Transactional(readOnly = true)
    public List<TelegramGroupStatusResponse> list() {
        return groups.findAll().stream().sorted(Comparator.comparing(TelegramGroup::getPurpose))
                .map(group -> new TelegramGroupStatusResponse(
                        group.getPurpose(), group.getPurpose().label(), properties.configured(), group.getChatId() != null,
                        group.isBotRemoved(), group.getTitle(), group.getLinkedAt(), group.getLastSuccessAt()))
                .toList();
    }

    @Transactional
    public TelegramLinkResponse createLink(TelegramGroupPurpose purpose, Long userId) {
        requireConfigured();
        var group = groups.lockByPurpose(purpose).orElseThrow();
        if (group.getChatId() != null) {
            throw new BusinessException(ErrorCode.CONFLICT, "Hãy ngắt kết nối nhóm hiện tại trước khi kết nối lại");
        }
        var code = TokenHashing.randomToken(32);
        var expiresAt = clock.instant().plus(CODE_TTL);
        group.issueCode(TokenHashing.sha256Hex(code), expiresAt, userId);
        return new TelegramLinkResponse("https://t.me/" + properties.botUsername() + "?startgroup=" + code, expiresAt);
    }

    @Transactional
    public void unlink(TelegramGroupPurpose purpose) {
        groups.lockByPurpose(purpose).orElseThrow().disconnect(false);
    }

    @Transactional(noRollbackFor = BusinessException.class)
    public void sendTest(TelegramGroupPurpose purpose) {
        requireConfigured();
        var group = groups.lockByPurpose(purpose).orElseThrow();
        var result = group.getChatId() == null ? Delivery.DISCONNECTED : deliver(group, formatter.format(
                "Thông báo thử", purpose.label() + " đã nhận được thông báo từ KSVH QC."), "/");
        if (result == Delivery.DISCONNECTED) {
            throw new BusinessException(ErrorCode.TELEGRAM_NOT_LINKED,
                    "Nhóm chưa kết nối hoặc bot đã bị xoá. Hãy kết nối lại");
        }
        if (result == Delivery.FAILED) {
            throw new BusinessException(ErrorCode.TELEGRAM_SEND_FAILED, "Chưa gửi được tới nhóm Telegram");
        }
    }

    @Transactional
    public String handle(TelegramClient.Update update) {
        if (!properties.configured() || update.chatId() == null || !update.isGroup()) return null;

        if (update.migrateToChatId() != null) {
            migrate(update.chatId(), update.migrateToChatId(), update.chatTitle());
            return null;
        }
        if (update.migrateFromChatId() != null) {
            migrate(update.migrateFromChatId(), update.chatId(), update.chatTitle());
            return null;
        }

        // Mọi tin đều kèm tên nhóm hiện tại, kể cả tin báo đổi tên → trang quản trị luôn hiện tên mới.
        groups.findByChatId(update.chatId()).ifPresent(group -> group.rename(update.chatTitle()));

        if (update.text() == null) return null;
        var parts = update.text().strip().split("\\s+", 2);
        if (parts.length != 2 || !parts[0].equalsIgnoreCase("/start@" + properties.botUsername())) return null;

        var hash = TokenHashing.sha256Hex(parts[1]);
        var all = groups.lockAll();
        var pending = all.stream().filter(group -> hash.equals(group.getCodeHash())).findFirst().orElse(null);
        var now = clock.instant();
        if (pending == null || !now.isBefore(pending.getCodeExpiresAt())) {
            return "Đường dẫn kết nối đã hết hạn, không hợp lệ hoặc đã dùng.";
        }
        if (all.stream().anyMatch(group -> update.chatId().equals(group.getChatId()))) {
            return "Nhóm này đã kết nối với một mục đích khác trong KSVH QC.";
        }
        pending.connect(update.chatId(), update.chatTitle(), now);
        return "<b>Đã kết nối</b>\n" + TelegramMessageFormatter.escape(pending.getPurpose().label());
    }

    @Transactional
    public Delivery send(TelegramGroupPurpose purpose, UUID bindingId, String html, String link) {
        if (!properties.configured()) return Delivery.FAILED;
        var group = groups.lockByPurpose(purpose).orElseThrow();
        if (!bindingId.equals(group.getBindingId())) return Delivery.DISCONNECTED;
        return deliver(group, html, link);
    }

    private void migrate(Long oldId, Long newId, String title) {
        var all = groups.lockAll();
        var existing = all.stream().filter(group -> newId.equals(group.getChatId())).findFirst().orElse(null);
        if (existing != null) {
            // Telegram có thể phát cả hai thông điệp nâng cấp. Tin từ supergroup chứa tên mới.
            existing.migrate(newId, title);
            return;
        }
        all.stream().filter(group -> oldId.equals(group.getChatId())).findFirst()
                .ifPresent(group -> group.migrate(newId, title));
    }

    private Delivery deliver(TelegramGroup group, String html, String link) {
        try {
            String buttonUrl = formatter.buttonUrl(link);
            var result = client.sendMessage(group.getChatId(), html, buttonUrl);
            if (result.migrateToChatId() != null && !groups.existsByChatId(result.migrateToChatId())) {
                group.migrate(result.migrateToChatId(), null);
                result = client.sendMessage(group.getChatId(), html, buttonUrl);
            }
            if (result.status() == 200) {
                group.markSuccess(clock.instant());
                return Delivery.SENT;
            }
            if (result.status() == 403) {
                group.disconnect(true);
                return Delivery.DISCONNECTED;
            }
            log.warn("Gửi Telegram cho nhóm {} lỗi HTTP {}", group.getPurpose(), result.status());
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        } catch (IOException | RuntimeException e) {
            log.warn("Gửi Telegram cho nhóm {} lỗi {}", group.getPurpose(), e.getClass().getSimpleName());
        }
        return Delivery.FAILED;
    }

    private void requireConfigured() {
        if (!properties.configured()) {
            throw new BusinessException(ErrorCode.TELEGRAM_NOT_CONFIGURED, "Máy chủ chưa cấu hình bot Telegram");
        }
    }
}
