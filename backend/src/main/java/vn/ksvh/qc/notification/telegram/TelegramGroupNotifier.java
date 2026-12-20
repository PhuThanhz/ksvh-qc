package vn.ksvh.qc.notification.telegram;

import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;
import vn.ksvh.qc.notification.domain.NotificationDispatch;
import vn.ksvh.qc.notification.domain.NotificationDispatchRepository;
import vn.ksvh.qc.notification.service.NotificationDispatchService.DispatchQueued;

@Service
@RequiredArgsConstructor
class TelegramGroupNotifier {

    static final String CHANNEL = "TELEGRAM_GROUP";

    record Payload(String html, String link) {}

    private final TelegramGroupRepository groups;
    private final NotificationDispatchRepository dispatches;
    private final TelegramProperties properties;
    private final TelegramMessageFormatter formatter;
    private final JsonMapper json;
    private final ApplicationEventPublisher events;

    @Transactional
    public void notify(TelegramGroupPurpose purpose, String title, String body, String link) {
        if (!properties.configured()) return;
        var bindingId = groups.findById(purpose).orElseThrow().getBindingId();
        if (bindingId == null) return;

        var payload = new Payload(formatter.formatGroup(title, body), link);
        var dispatch = dispatches.save(new NotificationDispatch(null, null, CHANNEL,
                purpose.name() + ":" + bindingId, title, json.writeValueAsString(payload)));
        events.publishEvent(new DispatchQueued(dispatch.getId()));
    }
}
