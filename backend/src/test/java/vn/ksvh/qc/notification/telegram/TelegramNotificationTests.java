package vn.ksvh.qc.notification.telegram;

import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import vn.ksvh.qc.notification.domain.NotificationDispatch;
import vn.ksvh.qc.notification.domain.NotificationDispatchRepository;
import vn.ksvh.qc.notification.domain.NotificationType;
import vn.ksvh.qc.notification.service.NotificationDispatchService;
import vn.ksvh.qc.notification.service.NotificationService;
import vn.ksvh.qc.security.permission.RoleCodes;
import vn.ksvh.qc.support.ApiTestSupport;

import java.io.IOException;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@TestPropertySource(properties = {
        "app.telegram.bot-token=test-token", "app.telegram.bot-username=@ksvh_test_bot",
        "app.telegram.polling=false", "app.client-url=https://qc.example.vn"})
class TelegramNotificationTests extends ApiTestSupport {

    private static final String API = "/api/v1/notifications/telegram";

    @MockitoBean
    private TelegramClient client;
    @Autowired
    private TelegramService service;
    @Autowired
    private NotificationService notificationService;
    @Autowired
    private NotificationDispatchService dispatchService;
    @Autowired
    private NotificationDispatchRepository dispatches;
    @Autowired
    private EntityManager em;

    private long userId;
    private long chatId;

    @BeforeEach
    void setUp() throws Exception {
        userId = insertUser("tg_user_" + suffix, RoleCodes.KSVH_INSPECTOR);
        chatId = 9_000_000_000L + userId;
        when(client.sendMessage(anyLong(), any(), any())).thenReturn(new TelegramClient.SendResult(200, null));
    }

    @Test
    void requiresLogin() throws Exception {
        mvc.perform(post(API + "/link")).andExpect(status().isUnauthorized());
    }

    @Test
    void connectsWithOneTimeCodeThenDisconnects() throws Exception {
        mvc.perform(get(API).with(as(userId))).andExpect(status().isOk())
                .andExpect(jsonPath("$.available").value(true)).andExpect(jsonPath("$.connected").value(false));

        String code = newCode(userId);
        assertThat(jdbc.queryForObject("SELECT code_hash FROM telegram_link_codes WHERE user_id = ?", String.class, userId))
                .hasSize(64).isNotEqualTo(code);

        assertThat(say(chatId, "/start " + code)).contains("Đã kết nối");
        assertThat(say(chatId + 1, "/start " + code)).contains("hết hạn hoặc đã dùng");
        mvc.perform(get(API).with(as(userId)))
                .andExpect(jsonPath("$.connected").value(true)).andExpect(jsonPath("$.displayName").value("Phú Test"));

        mvc.perform(delete(API + "/link").with(as(userId))).andExpect(status().isNoContent());
        flush();
        mvc.perform(get(API).with(as(userId))).andExpect(jsonPath("$.connected").value(false));
    }

    @Test
    void rejectsExpiredAndReplacedCodes() throws Exception {
        String first = newCode(userId);
        String second = newCode(userId);
        assertThat(say(chatId, "/start " + first)).contains("hết hạn");
        jdbc.update("UPDATE telegram_link_codes SET expires_at = now() - interval '1 second' WHERE user_id = ?", userId);
        em.clear();
        assertThat(say(chatId, "/start " + second)).contains("hết hạn");
        assertThat(service.canReceive(userId)).isFalse();
    }

    @Test
    void oneTelegramAccountServesOnlyTheLatestUser() throws Exception {
        long other = insertUser("tg_other_" + suffix, RoleCodes.STORE_MANAGER);
        link(userId);
        link(other);
        assertThat(service.canReceive(userId)).isFalse();
        assertThat(service.canReceive(other)).isTrue();
        assertThat(say(chatId, "/stop")).contains("Đã ngừng");
        flush();
        assertThat(service.canReceive(other)).isFalse();
    }

    @Test
    void ignoresGroupChatsAndAnswersUnknownText() {
        assertThat(service.handle(new TelegramClient.Update(1, null, "Nhóm", "/start abc"))).isNull();
        assertThat(say(chatId, "xin chào")).contains("Cài đặt thông báo");
    }

    @Test
    void sendsEscapedMessageWithButtonToTheRightScreen() throws Exception {
        link(userId);
        dispatch("Việc mới <A&B>", "Nhà hàng \"Quận 1\" <script>");

        ArgumentCaptor<String> html = ArgumentCaptor.forClass(String.class);
        verify(client).sendMessage(eq(chatId), html.capture(), eq("https://qc.example.vn/qc?tab=tasks&task=receive"));
        assertThat(html.getValue()).startsWith("<b>Việc mới &lt;A&amp;B&gt;</b>\n").doesNotContain("<script>");
        assertThat(telegramDispatch().getStatus()).isEqualTo("SENT");
    }

    @Test
    void notLinkedMeansNoTelegramDispatch() throws Exception {
        dispatch("Việc mới", "Nội dung");
        verify(client, never()).sendMessage(anyLong(), any(), any());
    }

    @Test
    void retriesTemporaryErrors() throws Exception {
        link(userId);
        when(client.sendMessage(anyLong(), any(), any())).thenThrow(new IOException("mất mạng"));
        dispatch("Việc mới", "Nội dung");
        assertThat(telegramDispatch().getStatus()).isEqualTo("FAILED");
        assertThat(service.canReceive(userId)).isTrue();

        reset(client);
        when(client.sendMessage(anyLong(), any(), any())).thenReturn(new TelegramClient.SendResult(200, null));
        dispatchService.sendSingle(telegramDispatch());
        assertThat(telegramDispatch().getStatus()).isEqualTo("SENT");
    }

    @Test
    void blockedBotDisconnectsWithoutRetry() throws Exception {
        link(userId);
        when(client.sendMessage(anyLong(), any(), any()))
                .thenReturn(new TelegramClient.SendResult(403, "Forbidden: bot was blocked by the user"));
        dispatch("Việc mới", "Nội dung");
        assertThat(telegramDispatch().getStatus()).isEqualTo("SENT");
        flush();
        assertThat(service.canReceive(userId)).isFalse();
        mvc.perform(post(API + "/test").with(as(userId))).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("TELEGRAM_NOT_LINKED"));
    }

    @Test
    void buttonNeedsAddressTelegramAccepts() {
        assertThat(new TelegramMessageFormatter("http://localhost:5273").buttonUrl("/qc")).isNull();
        assertThat(new TelegramMessageFormatter("http://127.0.0.1:5273").buttonUrl("/qc")).isEqualTo("http://127.0.0.1:5273/qc");
        assertThat(new TelegramMessageFormatter("https://qc.example.vn/").buttonUrl("//evil.com")).isNull();
        assertThat(new TelegramMessageFormatter("https://qc.example.vn/").buttonUrl("/qc")).isEqualTo("https://qc.example.vn/qc");
        assertThat(TelegramMessageFormatter.buttonText("https://qc.example.vn/admin/plans?plan=1")).isEqualTo("Xem kế hoạch");
        assertThat(TelegramMessageFormatter.buttonText("https://qc.example.vn/qc?tab=findings&finding=1")).isEqualTo("Xem chi tiết lỗi");
    }

    private String newCode(long uid) throws Exception {
        String url = read(mvc.perform(post(API + "/link").with(as(uid))).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString()).path("url").asString();
        assertThat(url).matches("https://t\\.me/ksvh_test_bot\\?start=[A-Za-z0-9_-]{1,64}");
        flush();
        return url.substring(url.indexOf('=') + 1);
    }

    private void link(long uid) throws Exception {
        assertThat(say(chatId, "/start " + newCode(uid))).contains("Đã kết nối");
        flush();
    }

    private String say(long chat, String text) {
        return service.handle(new TelegramClient.Update(1, chat, "Phú Test", text));
    }

    private void dispatch(String title, String body) {
        String link = "/qc?tab=tasks&task=receive";
        var n = notificationService.create(userId, NotificationType.INSPECTION_ASSIGNED, title, body, link);
        dispatchService.dispatchSync(userId, n.getId(), title, body, link);
    }

    private NotificationDispatch telegramDispatch() {
        List<NotificationDispatch> found = dispatches.findAll().stream()
                .filter(d -> d.getUserId().equals(userId) && "TELEGRAM".equals(d.getChannel())).toList();
        assertThat(found).hasSize(1);
        return found.getFirst();
    }

    private void flush() {
        em.flush();
        em.clear();
    }
}
