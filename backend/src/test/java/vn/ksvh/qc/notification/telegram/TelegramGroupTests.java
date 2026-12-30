package vn.ksvh.qc.notification.telegram;

import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import vn.ksvh.qc.inspection.api.event.AppealMeetingRequiredEvent;
import vn.ksvh.qc.inspection.api.event.FindingAppealedEvent;
import vn.ksvh.qc.inspection.api.event.FindingM4AlertEvent;
import vn.ksvh.qc.inspection.api.event.InspectionAssignmentDigestEvent;
import vn.ksvh.qc.inspection.api.event.PlanSubmittedEvent;
import vn.ksvh.qc.inspection.api.event.RemediationDigestEvent;
import vn.ksvh.qc.notification.service.NotificationDispatchService;
import vn.ksvh.qc.security.permission.PermissionCodes;
import vn.ksvh.qc.security.permission.RoleCodes;
import vn.ksvh.qc.support.ApiTestSupport;

import java.io.IOException;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.LongStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@TestPropertySource(properties = {
        "app.telegram.bot-token=test-token", "app.telegram.bot-username=@ksvh_test_bot",
        "app.telegram.polling=false", "app.client-url=https://qc.example.vn"})
class TelegramGroupTests extends ApiTestSupport {

    private static final String API = "/api/v1/notifications/telegram/groups";
    private static final long CHAT = -3_214_987_654L;
    private static final long SUPERGROUP = -100_321_498_765_401L;

    @MockitoBean
    private TelegramClient client;

    @Autowired
    private TelegramUpdatePoller poller;

    @Autowired
    private EntityManager em;

    @Autowired
    private ApplicationEventPublisher events;

    @Autowired
    private PlatformTransactionManager transactionManager;

    @Autowired
    private NotificationDispatchService dispatches;

    @Autowired
    private TelegramGroupService groups;

    private long admin;

    @BeforeEach
    void setUp() throws Exception {
        admin = insertUser("group_admin_" + suffix, RoleCodes.SYSTEM_ADMIN);
        when(client.sendMessage(anyLong(), anyString(), nullable(String.class)))
                .thenReturn(new TelegramClient.SendResult(200, null));
    }

    @Test
    void allGroupOperationsRequireSystemConfig() throws Exception {
        mvc.perform(get(API)).andExpect(status().isUnauthorized());
        mvc.perform(get(API).with(as(admin))).andExpect(status().isForbidden());
        mvc.perform(post(API + "/ASSIGNMENT/link").with(as(admin))).andExpect(status().isForbidden());
        mvc.perform(delete(API + "/ASSIGNMENT/link").with(as(admin))).andExpect(status().isForbidden());
        mvc.perform(post(API + "/ASSIGNMENT/test").with(as(admin))).andExpect(status().isForbidden());
        mvc.perform(get(API).with(as(admin, PermissionCodes.SYSTEM_CONFIG)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(3));
        assertThat(jdbc.queryForList("""
                SELECT r.code FROM roles r JOIN role_permissions rp ON rp.role_id = r.id
                WHERE rp.permission = 'system:config'
                """, String.class)).containsExactly(RoleCodes.SYSTEM_ADMIN);
    }

    @Test
    void rejectsInvalidExpiredReusedAndDuplicateGroupCodes() throws Exception {
        say(CHAT, "/start@some_other_bot invalid");
        verifyNoInteractions(client);
        say(CHAT, "/start@ksvh_test_bot invalid");
        verify(client).sendMessage(eq(CHAT), contains("không hợp lệ"), isNull());

        var expired = link("ASSIGNMENT");
        assertThat(jdbc.queryForObject("SELECT code_hash FROM telegram_groups WHERE purpose = 'ASSIGNMENT'", String.class))
                .hasSize(64).isNotEqualTo(expired);
        jdbc.update("UPDATE telegram_groups SET code_expires_at = now() - interval '1 second' WHERE purpose = 'ASSIGNMENT'");
        em.clear();
        say(CHAT, start(expired));
        assertThat(chat("ASSIGNMENT")).isNull();

        var assignment = link("ASSIGNMENT");
        say(CHAT, start(assignment));
        assertThat(chat("ASSIGNMENT")).isEqualTo(CHAT);
        say(CHAT - 1, start(assignment));
        assertThat(chat("ASSIGNMENT")).isEqualTo(CHAT);
        verify(client).sendMessage(eq(CHAT - 1), contains("đã dùng"), isNull());

        var approval = link("APPROVAL");
        say(CHAT, start(approval));
        assertThat(chat("APPROVAL")).isNull();
        verify(client).sendMessage(eq(CHAT), contains("mục đích khác"), isNull());
        say(CHAT - 1, start(approval));
        assertThat(chat("APPROVAL")).isEqualTo(CHAT - 1);
    }

    @Test
    void ignoresStopMigratesGroupAndReportsBotRemoval() throws Exception {
        say(CHAT, start(link("REMEDIATION")));
        clearInvocations(client);
        say(CHAT, "/stop");
        say(CHAT, "Tin nhắn trong nhóm");
        verifyNoInteractions(client);
        assertThat(chat("REMEDIATION")).isEqualTo(CHAT);

        poller.process(new TelegramClient.Update(2, CHAT, null, null, "group", "Nhóm cũ", SUPERGROUP, null));
        poller.process(new TelegramClient.Update(3, SUPERGROUP, null, null, "supergroup", "Nhóm mới", null, CHAT));
        assertThat(chat("REMEDIATION")).isEqualTo(SUPERGROUP);
        poller.process(new TelegramClient.Update(4, SUPERGROUP, "Test", "", "supergroup", "Nhóm đổi tên", null, null));

        mvc.perform(post(API + "/REMEDIATION/test").with(as(admin, PermissionCodes.SYSTEM_CONFIG)))
                .andExpect(status().isNoContent());
        verify(client).sendMessage(eq(SUPERGROUP), contains("Thông báo thử"), eq("https://qc.example.vn/"));

        when(client.sendMessage(eq(SUPERGROUP), anyString(), anyString()))
                .thenReturn(new TelegramClient.SendResult(403, "Forbidden"));
        mvc.perform(post(API + "/REMEDIATION/test").with(as(admin, PermissionCodes.SYSTEM_CONFIG)))
                .andExpect(status().isBadRequest());
        mvc.perform(get(API).with(as(admin, PermissionCodes.SYSTEM_CONFIG)))
                .andExpect(jsonPath("$[2].connected").value(false))
                .andExpect(jsonPath("$[2].botRemoved").value(true))
                .andExpect(jsonPath("$[2].title").value("Nhóm đổi tên"));
        assertThat(chat("REMEDIATION")).isNull();
    }

    @Test
    void routesEventsAndBoundsDigestLists() throws Exception {
        say(CHAT, start(link("ASSIGNMENT")));
        say(CHAT - 1, start(link("APPROVAL")));
        say(CHAT - 2, start(link("REMEDIATION")));
        clearInvocations(client);

        LocalDate day = LocalDate.of(2026, 12, 21);
        var assignments = LongStream.rangeClosed(1, 17).mapToObj(id -> new InspectionAssignmentDigestEvent.Assignment(
                id, "Cửa hàng <B> " + id, "Chuyên viên " + id)).toList();
        events.publishEvent(new InspectionAssignmentDigestEvent(day, assignments, List.of()));
        events.publishEvent(new InspectionAssignmentDigestEvent(day, List.of(), List.of()));
        events.publishEvent(new RemediationDigestEvent(day, List.of()));
        events.publishEvent(new PlanSubmittedEvent(1L, "KH-1", "Kế hoạch", admin, "Trưởng nhóm"));
        events.publishEvent(new FindingAppealedEvent(1L, 1L, 1L, "Nhà hàng", "Tiêu chí", List.of()));
        events.publishEvent(new AppealMeetingRequiredEvent(1L, 1L, 1L, "Nhà hàng", "Tiêu chí"));
        events.publishEvent(new FindingM4AlertEvent(1L, 1L, 1L, "Nhà hàng", "Tiêu chí", 10));
        events.publishEvent(new RemediationDigestEvent(day, List.of(new RemediationDigestEvent.Restaurant("Nhà hàng", 2, 1))));
        em.flush();

        var rows = jdbc.queryForList("""
                SELECT recipient, content, title FROM notification_dispatches WHERE channel = 'TELEGRAM_GROUP'
                ORDER BY id
                """);
        assertThat(rows).hasSize(6);
        assertThat(rows).extracting(row -> ((String) row.get("recipient")).split(":")[0])
                .containsExactly("ASSIGNMENT", "APPROVAL", "APPROVAL", "APPROVAL", "REMEDIATION", "REMEDIATION");
        assertThat(rows.getFirst().get("content")).asString()
                .contains("Chuyên viên 15", "Cửa hàng &lt;B&gt;", "và 2 nhà hàng khác")
                .doesNotContain("Chuyên viên 16", "<B>");
        assertThat(rows.getFirst().get("content")).asString().contains("\"link\":\"/\"");
        assertThat(rows.get(2).get("content")).asString()
                .contains("Khiếu nại mới", "\"link\":\"/admin/findings?status=APPEALED&finding=1\"");
        assertThat(rows.getLast().get("content")).asString().contains("2 lỗi quá hạn", "1 lỗi đến hạn ngày mai");
        verifyNoInteractions(client);
    }

    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    void sendsOnlyAfterCommitRetriesTransientErrorsAndCancelsOldBindings() throws Exception {
        var transaction = new TransactionTemplate(transactionManager);
        // Mã kế hoạch kèm suffix để chỉ đọc và chỉ dọn đúng dữ liệu test này đã commit.
        try {
            say(CHAT, start(link("APPROVAL")));
            clearInvocations(client);
            transaction.executeWithoutResult(status -> {
                events.publishEvent(new PlanSubmittedEvent(1L, "KH-ROLLBACK-" + suffix, "Kế hoạch huỷ", admin, "Trưởng nhóm"));
                status.setRollbackOnly();
            });
            verifyNoInteractions(client);
            assertThat(jdbc.queryForObject("""
                    SELECT count(*) FROM notification_dispatches WHERE channel = 'TELEGRAM_GROUP' AND content LIKE ?
                    """, Integer.class, "%" + suffix + "%")).isZero();

            when(client.sendMessage(eq(CHAT), contains("KH-RETRY"), anyString()))
                    .thenThrow(new IOException("mất mạng"))
                    .thenReturn(new TelegramClient.SendResult(200, null));
            transaction.executeWithoutResult(status -> {
                events.publishEvent(new PlanSubmittedEvent(2L, "KH-RETRY-" + suffix, "Kế hoạch", admin, "Trưởng nhóm"));
                verifyNoInteractions(client);
            });
            awaitGroupDispatch("FAILED");
            dispatches.retryFailedDispatches();
            awaitGroupDispatch("SENT");
            verify(client, times(2)).sendMessage(eq(CHAT), contains("KH-RETRY"), eq("https://qc.example.vn/admin/plans?plan=2"));

            when(client.sendMessage(eq(CHAT), contains("KH-OLD"), anyString())).thenThrow(new IOException("mất mạng"));
            transaction.executeWithoutResult(status ->
                    events.publishEvent(new PlanSubmittedEvent(3L, "KH-OLD-" + suffix, "Kế hoạch", admin, "Trưởng nhóm")));
            awaitGroupDispatch("FAILED");
            groups.unlink(TelegramGroupPurpose.APPROVAL);
            say(CHAT - 1, start(link("APPROVAL")));
            clearInvocations(client);
            dispatches.retryFailedDispatches();
            awaitGroupDispatch("CANCELLED");
            verifyNoInteractions(client);
        } finally {
            groups.unlink(TelegramGroupPurpose.APPROVAL);
            // Sự kiện còn tạo thông báo trong app cho mọi Quản lý/Trưởng nhóm KSVH, không chỉ tin nhóm Telegram.
            jdbc.update("DELETE FROM notification_dispatches WHERE content LIKE ?", "%" + suffix + "%");
            jdbc.update("DELETE FROM notifications WHERE body LIKE ?", "%" + suffix + "%");
            jdbc.update("DELETE FROM users WHERE id = ?", admin);
        }
    }

    private void awaitGroupDispatch(String expectedStatus) throws InterruptedException {
        for (int attempt = 0; attempt < 100; attempt++) {
            var row = jdbc.queryForMap("""
                    SELECT status, user_id FROM notification_dispatches
                    WHERE channel = 'TELEGRAM_GROUP' AND content LIKE ? ORDER BY id DESC LIMIT 1
                    """, "%" + suffix + "%");
            assertThat(row.get("user_id")).isNull();
            if (expectedStatus.equals(row.get("status"))) return;
            Thread.sleep(25);
        }
        throw new AssertionError("Nhóm Telegram chưa chuyển sang " + expectedStatus);
    }

    private String link(String purpose) throws Exception {
        var result = mvc.perform(post(API + "/" + purpose + "/link").with(as(admin, PermissionCodes.SYSTEM_CONFIG)))
                .andExpect(status().isOk()).andReturn();
        if (em.isJoinedToTransaction()) em.flush();
        String url = read(result.getResponse().getContentAsString()).get("url").asString();
        assertThat(url).startsWith("https://t.me/ksvh_test_bot?startgroup=");
        return url.substring(url.indexOf('=') + 1);
    }

    private Long chat(String purpose) {
        em.flush();
        return jdbc.queryForObject("SELECT chat_id FROM telegram_groups WHERE purpose = ?", Long.class, purpose);
    }

    private static String start(String code) {
        return "/start@ksvh_test_bot " + code;
    }

    private void say(long chat, String text) throws InterruptedException {
        poller.process(new TelegramClient.Update(1, chat, "Test", text, "group", "Nhóm thử", null, null));
    }
}
