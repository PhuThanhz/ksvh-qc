package vn.ksvh.qc.notification.service;

import org.junit.jupiter.api.Test;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import vn.ksvh.qc.user.api.UserSessionsInvalidated;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.assertThatCode;

/** Phiên bị thu hồi (khoá tài khoản, đặt lại mật khẩu) → đóng mọi kênh SSE của đúng người đó. */
class NotificationSseServiceTests {

    @Test
    void sessionsInvalidatedCompletesOnlyThatUsersEmitters() {
        NotificationSseService service = new NotificationSseService();
        SseEmitter locked1 = service.subscribe(1L);
        SseEmitter locked2 = service.subscribe(1L);
        SseEmitter other = service.subscribe(2L);

        service.onSessionsInvalidated(new UserSessionsInvalidated(1L));

        assertThatThrownBy(() -> locked1.send("x")).isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> locked2.send("x")).isInstanceOf(IllegalStateException.class);
        assertThatCode(() -> other.send("x")).doesNotThrowAnyException();
    }
}
