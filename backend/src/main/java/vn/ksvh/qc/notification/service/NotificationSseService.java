package vn.ksvh.qc.notification.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import vn.ksvh.qc.notification.dto.NotificationResponse;
import vn.ksvh.qc.user.api.UserSessionsInvalidated;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

/**
 * Kênh Server-Sent Events (SSE) đẩy thông báo real-time tới từng người dùng đang mở trình duyệt.
 * Mỗi người dùng có thể mở nhiều tab cùng lúc; kết nối chết được tự động dọn dẹp.
 */
@Slf4j
@Service
public class NotificationSseService {

    private static final long EMITTER_TIMEOUT_MS = 30L * 60 * 1000;

    private final Map<Long, CopyOnWriteArrayList<SseEmitter>> emitters = new ConcurrentHashMap<>();

    public SseEmitter subscribe(Long userId) {
        SseEmitter emitter = new SseEmitter(EMITTER_TIMEOUT_MS);
        CopyOnWriteArrayList<SseEmitter> list = emitters.computeIfAbsent(userId, k -> new CopyOnWriteArrayList<>());
        list.add(emitter);

        Runnable cleanup = () -> remove(userId, emitter);
        emitter.onCompletion(cleanup);
        emitter.onTimeout(cleanup);
        emitter.onError(err -> cleanup.run());

        try {
            emitter.send(SseEmitter.event().name("connected").data("ok"));
        } catch (IOException ex) {
            remove(userId, emitter);
        }
        return emitter;
    }

    public void push(Long userId, NotificationResponse payload) {
        if (userId == null || payload == null) {
            return;
        }
        List<SseEmitter> list = emitters.get(userId);
        if (list == null || list.isEmpty()) {
            return;
        }
        for (SseEmitter emitter : list) {
            try {
                emitter.send(SseEmitter.event()
                        .name("notification")
                        .data(payload, MediaType.APPLICATION_JSON));
            } catch (IOException | IllegalStateException ex) {
                remove(userId, emitter);
            }
        }
    }

    /**
     * Đóng mọi kênh SSE đang mở của người dùng khi phiên đăng nhập của họ bị thu hồi (khoá tài khoản, đặt lại mật khẩu).
     * Chạy sau khi giao dịch thay đổi tài khoản commit thành công.
     * Lưu ý: access token đã cấp vẫn hợp lệ tới khi hết hạn nên trình duyệt có thể kết nối lại trong khoảng đó;
     * hết hạn thì làm mới token thất bại và trình duyệt dừng kết nối.
     */
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    void onSessionsInvalidated(UserSessionsInvalidated event) {
        disconnect(event.userId());
    }

    public void disconnect(Long userId) {
        if (userId == null) {
            return;
        }
        List<SseEmitter> list = emitters.remove(userId);
        if (list == null) {
            return;
        }
        for (SseEmitter emitter : list) {
            try {
                emitter.complete();
            } catch (IllegalStateException ignored) {
                // emitter đã đóng trước đó
            }
        }
        log.info("Đã đóng {} kênh SSE của user #{} do phiên bị thu hồi", list.size(), userId);
    }

    @Scheduled(fixedRate = 25_000)
    void heartbeat() {
        if (emitters.isEmpty()) {
            return;
        }
        emitters.forEach((userId, list) -> {
            for (SseEmitter emitter : list) {
                try {
                    emitter.send(SseEmitter.event().comment("ping"));
                } catch (IOException | IllegalStateException ex) {
                    remove(userId, emitter);
                }
            }
        });
    }

    private void remove(Long userId, SseEmitter emitter) {
        CopyOnWriteArrayList<SseEmitter> list = emitters.get(userId);
        if (list != null) {
            list.remove(emitter);
            if (list.isEmpty()) {
                emitters.remove(userId, list);
            }
        }
    }
}
