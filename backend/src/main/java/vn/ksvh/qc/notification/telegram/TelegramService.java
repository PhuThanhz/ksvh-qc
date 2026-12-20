package vn.ksvh.qc.notification.telegram;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.ksvh.qc.shared.error.BusinessException;
import vn.ksvh.qc.shared.error.ErrorCode;
import vn.ksvh.qc.shared.util.TokenHashing;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;

/** Kết nối tài khoản Telegram bằng mã dùng một lần và gửi thông báo qua bot. */
@Slf4j
@Service
@RequiredArgsConstructor
public class TelegramService {

    public enum Result { SENT, GONE, FAILED }

    private static final Duration CODE_TTL = Duration.ofMinutes(10);

    private final TelegramProperties properties;
    private final TelegramClient client;
    private final TelegramLinkRepository links;
    private final TelegramLinkCodeRepository codes;
    private final TelegramMessageFormatter formatter;
    private final Clock clock;

    @Transactional(readOnly = true)
    public TelegramStatusResponse status(Long userId) {
        return links.findById(userId)
                .map(l -> new TelegramStatusResponse(properties.configured(), true, l.getDisplayName()))
                .orElseGet(() -> new TelegramStatusResponse(properties.configured(), false, null));
    }

    @Transactional(readOnly = true)
    public boolean canReceive(Long userId) {
        return properties.configured() && links.existsById(userId);
    }

    @Transactional
    public TelegramLinkResponse createLink(Long userId) {
        requireConfigured();
        String code = TokenHashing.randomToken(32);
        Instant expiresAt = clock.instant().plus(CODE_TTL);
        codes.findById(userId).ifPresentOrElse(
                c -> c.renew(TokenHashing.sha256Hex(code), expiresAt),
                () -> codes.save(new TelegramLinkCode(userId, TokenHashing.sha256Hex(code), expiresAt)));
        return new TelegramLinkResponse("https://t.me/" + properties.botUsername() + "?start=" + code, expiresAt);
    }

    @Transactional
    public void unlink(Long userId) {
        links.deleteById(userId);
        codes.deleteById(userId);
    }

    @Transactional(noRollbackFor = BusinessException.class)
    public void sendTest(Long userId) {
        requireConfigured();
        Result result = send(userId, formatter.format("Thông báo thử", "Tài khoản này đã nhận được thông báo từ KSVH QC."), "/");
        if (result == Result.GONE) {
            throw new BusinessException(ErrorCode.TELEGRAM_NOT_LINKED, "Telegram chưa kết nối hoặc bot đã bị chặn. Hãy kết nối lại");
        }
        if (result == Result.FAILED) {
            throw new BusinessException(ErrorCode.TELEGRAM_SEND_FAILED, "Chưa gửi được tới Telegram, vui lòng thử lại sau");
        }
    }

    /** GONE = đã ngắt kết nối hoặc người dùng chặn bot (không thử lại); FAILED = lỗi tạm thời, job thử lại sau. */
    @Transactional
    public Result send(Long userId, String html, String link) {
        if (!properties.configured()) {
            return Result.FAILED;
        }
        TelegramLink target = links.findById(userId).orElse(null);
        if (target == null) {
            return Result.GONE;
        }
        try {
            TelegramClient.SendResult res = client.sendMessage(target.getChatId(), html, formatter.buttonUrl(link));
            if (res.status() == 200) {
                target.markSuccess(clock.instant());
                return Result.SENT;
            }
            String reason = res.description() == null ? "" : res.description().toLowerCase();
            if (res.status() == 403 || (res.status() == 400 && reason.contains("chat not found"))) {
                log.info("Người dùng #{} đã chặn bot Telegram, ngắt kết nối", userId);
                links.delete(target);
                return Result.GONE;
            }
            log.warn("Gửi Telegram cho người dùng #{} lỗi {}: {}", userId, res.status(), res.description());
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        } catch (Exception e) {
            log.warn("Gửi Telegram cho người dùng #{} lỗi: {}", userId, e.getClass().getSimpleName());
        }
        return Result.FAILED;
    }

    /** Xử lý tin người dùng nhắn cho bot, trả về câu trả lời (null = không trả lời). */
    @Transactional
    public String handle(TelegramClient.Update update) {
        if (!update.isPrivate() || update.chatId() == null || update.text() == null || update.text().isBlank()) {
            return null;
        }
        String[] parts = update.text().trim().split("\\s+", 2);
        return switch (parts[0]) {
            case "/start" -> parts.length == 2 ? connect(update, parts[1]) : help();
            case "/stop" -> disconnect(update.chatId());
            default -> help();
        };
    }

    private String connect(TelegramClient.Update update, String code) {
        TelegramLinkCode pending = codes.findByCodeHash(TokenHashing.sha256Hex(code)).orElse(null);
        if (pending == null || !clock.instant().isBefore(pending.getExpiresAt())) {
            return "Đường dẫn kết nối đã hết hạn hoặc đã dùng. Hãy bấm <b>Kết nối</b> lại trong ứng dụng KSVH QC.";
        }
        Long userId = pending.getUserId();
        codes.delete(pending);
        // Một tài khoản Telegram chỉ nhận cho một người dùng: kết nối mới thay kết nối cũ.
        links.findByChatId(update.chatId()).filter(l -> !l.getUserId().equals(userId)).ifPresent(links::delete);
        links.flush();
        String name = update.senderName() == null || update.senderName().isBlank() ? null
                : update.senderName().substring(0, Math.min(150, update.senderName().length()));
        links.findById(userId).ifPresentOrElse(
                l -> l.relink(update.chatId(), name, clock.instant()),
                () -> links.save(new TelegramLink(userId, update.chatId(), name, clock.instant())));
        return "<b>Đã kết nối KSVH QC</b>\nBạn sẽ nhận việc mới, nhắc hạn và lỗi cần khắc phục tại đây. Nhắn /stop để ngừng nhận.";
    }

    private String disconnect(Long chatId) {
        links.findByChatId(chatId).ifPresent(links::delete);
        return "Đã ngừng gửi thông báo. Muốn nhận lại, bấm <b>Kết nối</b> trong ứng dụng KSVH QC.";
    }

    private static String help() {
        return "Đây là bot thông báo của KSVH QC. Để nhận thông báo, mở ứng dụng, vào <b>Cài đặt thông báo</b> và bấm <b>Kết nối</b> ở mục Telegram.";
    }

    private void requireConfigured() {
        if (!properties.configured()) {
            throw new BusinessException(ErrorCode.TELEGRAM_NOT_CONFIGURED, "Máy chủ chưa cấu hình bot Telegram");
        }
    }
}
