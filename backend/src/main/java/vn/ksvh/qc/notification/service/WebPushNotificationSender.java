package vn.ksvh.qc.notification.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import vn.ksvh.qc.notification.domain.NotificationDispatch;
import vn.ksvh.qc.notification.push.WebPushService;

/** Kênh thông báo đẩy: recipient = "sub:<id thiết bị>", content = JSON đã dựng sẵn. */
@Component
@RequiredArgsConstructor
public class WebPushNotificationSender implements NotificationChannelSender {

    public static final String CHANNEL = "WEB_PUSH";
    private static final String PREFIX = "sub:";

    private final WebPushService webPushService;

    static String recipientOf(Long deviceId) {
        return PREFIX + deviceId;
    }

    @Override
    public boolean supports(String channel) {
        return CHANNEL.equals(channel);
    }

    @Override
    public void send(NotificationDispatch dispatch) throws Exception {
        String recipient = dispatch.getRecipient();
        if (recipient == null || !recipient.startsWith(PREFIX)) {
            return; // dữ liệu lạ: coi như xong, không thử lại
        }
        Long deviceId = Long.valueOf(recipient.substring(PREFIX.length()));
        // GONE: thiết bị đã huỷ đăng ký → không thử lại. FAILED: ném lỗi để job thử lại sau.
        if (webPushService.send(deviceId, dispatch.getContent()) == WebPushService.Result.FAILED) {
            throw new IllegalStateException("Gửi thông báo đẩy tới thiết bị #" + deviceId + " thất bại");
        }
    }
}
