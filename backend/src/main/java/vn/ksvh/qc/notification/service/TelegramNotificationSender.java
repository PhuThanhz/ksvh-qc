package vn.ksvh.qc.notification.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import vn.ksvh.qc.notification.domain.Notification;
import vn.ksvh.qc.notification.domain.NotificationDispatch;
import vn.ksvh.qc.notification.domain.NotificationRepository;
import vn.ksvh.qc.notification.telegram.TelegramService;

/**
 * Kênh Telegram: content = tin HTML đã dựng sẵn. Tài khoản nhận tra lại lúc gửi, nên đã ngắt kết nối
 * thì lần thử lại cũng không gửi nữa.
 */
@Component
@RequiredArgsConstructor
public class TelegramNotificationSender implements NotificationChannelSender {

    public static final String CHANNEL = "TELEGRAM";

    private final TelegramService telegramService;
    private final NotificationRepository notifications;

    static String recipientOf(Long userId) {
        return "user:" + userId;
    }

    @Override
    public boolean supports(String channel) {
        return CHANNEL.equals(channel);
    }

    @Override
    public void send(NotificationDispatch dispatch) {
        String link = dispatch.getNotificationId() == null ? null
                : notifications.findById(dispatch.getNotificationId()).map(Notification::getLink).orElse(null);
        if (telegramService.send(dispatch.getUserId(), dispatch.getContent(), link) == TelegramService.Result.FAILED) {
            throw new IllegalStateException("Gửi Telegram cho người dùng #" + dispatch.getUserId() + " thất bại");
        }
    }
}
