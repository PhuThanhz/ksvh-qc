package vn.ksvh.qc.notification.telegram;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;
import vn.ksvh.qc.notification.domain.NotificationDispatch;
import vn.ksvh.qc.notification.service.NotificationChannelSender;

import java.io.IOException;
import java.util.UUID;

@Component
@RequiredArgsConstructor
class TelegramGroupSender implements NotificationChannelSender {

    private final TelegramGroupService groups;
    private final JsonMapper json;

    @Override
    public boolean supports(String channel) {
        return TelegramGroupNotifier.CHANNEL.equals(channel);
    }

    @Override
    public void send(NotificationDispatch dispatch) throws IOException {
        var target = dispatch.getRecipient().split(":", 2);
        var purpose = TelegramGroupPurpose.valueOf(target[0]);
        var bindingId = UUID.fromString(target[1]);
        var payload = json.readValue(dispatch.getContent(), TelegramGroupNotifier.Payload.class);
        switch (groups.send(purpose, bindingId, payload.html(), payload.link())) {
            case FAILED -> throw new IOException("Chưa gửi được tin đến nhóm " + purpose.label());
            case DISCONNECTED -> dispatch.markCancelled("Nhóm Telegram đã ngắt kết nối");
            case SENT -> { }
        }
    }
}
