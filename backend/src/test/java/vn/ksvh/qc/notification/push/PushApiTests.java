package vn.ksvh.qc.notification.push;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.ResultActions;
import vn.ksvh.qc.notification.domain.NotificationDispatch;
import vn.ksvh.qc.notification.domain.NotificationDispatchRepository;
import vn.ksvh.qc.notification.service.NotificationDispatchService;
import vn.ksvh.qc.security.permission.RoleCodes;
import vn.ksvh.qc.support.ApiTestSupport;

import jakarta.persistence.EntityManager;

import java.net.URI;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class PushApiTests extends ApiTestSupport {

    /** Khoá p256dh/auth hợp lệ (RFC 8291 Phụ lục A). */
    private static final String P256DH = "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4";
    private static final String AUTH = "BTBZMqHH6r4Tts7J_aSIgg";

    @MockitoBean
    private PushTransport transport;

    @Autowired
    private NotificationDispatchService dispatchService;

    @Autowired
    private NotificationDispatchRepository dispatches;

    @Autowired
    private EntityManager em;

    private long userId;

    @BeforeEach
    void setUp() throws Exception {
        userId = insertUser("push_user_" + suffix, RoleCodes.KSVH_INSPECTOR);
        when(transport.post(any(), any(), any())).thenReturn(201);
    }

    @Test
    void publicKeyIsExposedWhenConfigured() throws Exception {
        mvc.perform(get("/api/v1/notifications/push/public-key").with(as(userId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enabled").value(true))
                .andExpect(jsonPath("$.publicKey").value(org.hamcrest.Matchers.startsWith("B")));
    }

    @Test
    void subscribeRequiresLogin() throws Exception {
        mvc.perform(withJson(post("/api/v1/notifications/push/subscriptions"), body(endpoint("a"))))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void rejectsNonPushServiceEndpoints() throws Exception {
        for (String bad : List.of(
                "http://fcm.googleapis.com/fcm/send/x",            // không https
                "https://evil.example.com/collect",                 // host lạ
                "https://fcm.googleapis.com.evil.com/x",            // giả mạo hậu tố
                "https://localhost/fcm/send/x",                     // nội bộ
                "https://169.254.169.254/latest/meta-data",         // metadata cloud
                "https://fcm.googleapis.com:8443/fcm/send/x",       // cổng lạ
                "https://user@fcm.googleapis.com/fcm/send/x")) {    // userinfo
            subscribe(userId, bad).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.code").value("PUSH_INVALID_SUBSCRIPTION"));
        }
        for (String ok : List.of("https://fcm.googleapis.com/fcm/send/abc", "https://web.push.apple.com/QGx",
                "https://updates.push.services.mozilla.com/wpush/v2/x", "https://wns2-par02p.notify.windows.com/w/?token=x")) {
            subscribe(userId, ok).andExpect(status().isNoContent());
        }
    }

    @Test
    void rejectsInvalidKeys() throws Exception {
        mvc.perform(withJson(post("/api/v1/notifications/push/subscriptions"), Map.of(
                        "endpoint", endpoint("k"), "keys", Map.of("p256dh", "abc", "auth", AUTH))).with(as(userId)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("PUSH_INVALID_SUBSCRIPTION"));
    }

    @Test
    void sameEndpointMovesToNewUserAndUnsubscribeOnlyAffectsOwnDevice() throws Exception {
        long other = insertUser("push_other_" + suffix, RoleCodes.STORE_MANAGER);
        String ep = endpoint("shared");
        subscribe(userId, ep).andExpect(status().isNoContent());
        subscribe(other, ep).andExpect(status().isNoContent());
        assertThat(ownerOf(ep)).isEqualTo(other);

        // Người cũ không xoá được thiết bị giờ thuộc người khác
        mvc.perform(withJson(delete("/api/v1/notifications/push/subscriptions"), Map.of("endpoint", ep)).with(as(userId)))
                .andExpect(status().isNoContent());
        assertThat(ownerOf(ep)).isEqualTo(other);

        mvc.perform(withJson(delete("/api/v1/notifications/push/subscriptions"), Map.of("endpoint", ep)).with(as(other)))
                .andExpect(status().isNoContent());
        assertThat(countEndpoint(ep)).isZero();
    }

    @Test
    void keepsAtMostTenDevicesPerUser() throws Exception {
        for (int i = 0; i < 12; i++) {
            subscribe(userId, endpoint("d" + i)).andExpect(status().isNoContent());
        }
        assertThat(devices()).isEqualTo(WebPushService.MAX_DEVICES_PER_USER);
    }

    @Test
    void notificationIsPushedToEachDeviceWithEncryptedBodyAndVapidHeaders() throws Exception {
        subscribe(userId, endpoint("p1")).andExpect(status().isNoContent());
        subscribe(userId, "https://web.push.apple.com/p2").andExpect(status().isNoContent());

        dispatchService.dispatchSync(userId, null, "Kế hoạch mới", "Bạn được giao chấm 3 nhà hàng", "/qc?tab=tasks");

        List<NotificationDispatch> push = pushDispatches();
        assertThat(push).hasSize(2).allMatch(d -> "SENT".equals(d.getStatus()));
        assertThat(push.get(0).getContent()).contains("\"link\":\"/qc?tab=tasks\"").contains("Kế hoạch mới");

        @SuppressWarnings("unchecked")
        ArgumentCaptor<Map<String, String>> headers = ArgumentCaptor.forClass(Map.class);
        ArgumentCaptor<byte[]> bodies = ArgumentCaptor.forClass(byte[].class);
        verify(transport, times(2)).post(any(URI.class), headers.capture(), bodies.capture());
        assertThat(headers.getValue()).containsEntry("Content-Encoding", "aes128gcm").containsEntry("TTL", "86400")
                .hasEntrySatisfying("Authorization", v -> assertThat(v).startsWith("vapid t=").contains(", k=B"));
        // Nội dung đã mã hoá: không lộ chữ rõ
        assertThat(new String(bodies.getValue(), java.nio.charset.StandardCharsets.ISO_8859_1)).doesNotContain("Kế hoạch");
    }

    @Test
    void noPushWhenUserTurnedItOff() throws Exception {
        subscribe(userId, endpoint("off")).andExpect(status().isNoContent());
        jdbc.update("INSERT INTO user_notification_preferences (user_id, email_enabled, push_enabled, created_at, updated_at) VALUES (?, true, false, now(), now())", userId);

        dispatchService.dispatchSync(userId, null, "Tiêu đề", "Nội dung", "/qc");

        assertThat(pushDispatches()).isEmpty();
        verify(transport, never()).post(any(), any(), any());
    }

    @Test
    void goneDeviceIsRemovedWithoutRetryAndServerErrorIsRetried() throws Exception {
        String gone = endpoint("gone");
        String flaky = endpoint("flaky");
        subscribe(userId, gone).andExpect(status().isNoContent());
        subscribe(userId, flaky).andExpect(status().isNoContent());
        when(transport.post(eq(URI.create(gone)), any(), any())).thenReturn(410);
        when(transport.post(eq(URI.create(flaky)), any(), any())).thenReturn(503);

        dispatchService.dispatchSync(userId, null, "Tiêu đề", "Nội dung", "/qc");

        assertThat(countEndpoint(gone)).isZero();
        assertThat(pushDispatches()).extracting(NotificationDispatch::getStatus).containsExactlyInAnyOrder("SENT", "FAILED");

        // Dịch vụ push hoạt động lại → job thử lại gửi được
        when(transport.post(eq(URI.create(flaky)), any(), any())).thenReturn(201);
        dispatchService.retryFailedDispatches();
        assertThat(pushDispatches()).extracting(NotificationDispatch::getStatus).containsOnly("SENT");
    }

    @Test
    void testEndpointReportsDeliveredDevices() throws Exception {
        subscribe(userId, endpoint("t1")).andExpect(status().isNoContent());
        subscribe(userId, endpoint("t2")).andExpect(status().isNoContent());
        when(transport.post(eq(URI.create(endpoint("t2"))), any(), any())).thenReturn(500);

        mvc.perform(post("/api/v1/notifications/push/test").with(as(userId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sent").value(1))
                .andExpect(jsonPath("$.devices").value(2));
    }

    private ResultActions subscribe(long uid, String endpoint) throws Exception {
        return mvc.perform(withJson(post("/api/v1/notifications/push/subscriptions"), body(endpoint)).with(as(uid)));
    }

    private static Map<String, Object> body(String endpoint) {
        return Map.of("endpoint", endpoint, "keys", Map.of("p256dh", P256DH, "auth", AUTH));
    }

    private String endpoint(String id) {
        return "https://fcm.googleapis.com/fcm/send/" + suffix + "-" + id;
    }

    private Long ownerOf(String endpoint) {
        sync();
        return jdbc.queryForObject("SELECT user_id FROM push_subscriptions WHERE endpoint = ?", Long.class, endpoint);
    }

    private int devices() {
        sync();
        return jdbc.queryForObject("SELECT count(*) FROM push_subscriptions WHERE user_id = ?", Integer.class, userId);
    }

    private int countEndpoint(String endpoint) {
        sync();
        return jdbc.queryForObject("SELECT count(*) FROM push_subscriptions WHERE endpoint = ?", Integer.class, endpoint);
    }

    /** Đẩy thay đổi JPA xuống DB và bỏ cache để truy vấn JDBC thấy dữ liệu thật. */
    private void sync() {
        em.flush();
        em.clear();
    }

    private List<NotificationDispatch> pushDispatches() {
        return dispatches.findAll().stream()
                .filter(d -> d.getUserId().equals(userId) && "WEB_PUSH".equals(d.getChannel())).toList();
    }
}
