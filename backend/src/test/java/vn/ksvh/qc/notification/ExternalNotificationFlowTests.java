package vn.ksvh.qc.notification;

import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import vn.ksvh.qc.notification.domain.NotificationDispatch;
import vn.ksvh.qc.notification.domain.NotificationDispatchRepository;
import vn.ksvh.qc.notification.domain.NotificationType;
import vn.ksvh.qc.notification.service.NotificationDispatchService;
import vn.ksvh.qc.notification.service.NotificationService;
import vn.ksvh.qc.security.permission.RoleCodes;
import vn.ksvh.qc.support.ApiTestSupport;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class ExternalNotificationFlowTests extends ApiTestSupport {

    @Autowired
    private EntityManager em;

    @Autowired
    private NotificationService notificationService;

    @Autowired
    private NotificationDispatchService dispatchService;

    @Autowired
    private NotificationDispatchRepository dispatchRepository;

    private static final String[] NO_PERMS = new String[]{};

    @Test
    void testGetAndUpdateNotificationPreferences() throws Exception {
        long userId = insertUser("notif_pref_user", RoleCodes.KSVH_INSPECTOR);

        // 1. Mặc định email và thông báo đẩy đều bật; không còn Zalo
        mvc.perform(get("/api/v1/notifications/preferences").with(as(userId, NO_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.emailEnabled").value(true))
                .andExpect(jsonPath("$.pushEnabled").value(true))
                .andExpect(jsonPath("$.pushAvailable").value(true))
                .andExpect(jsonPath("$.pushDevices").value(0))
                .andExpect(jsonPath("$.zaloEnabled").doesNotExist());

        // 2. Tắt thông báo đẩy, đặt email tuỳ chọn
        String reqBody = """
                {
                    "emailEnabled": true,
                    "pushEnabled": false,
                    "customEmail": "inspector_lead@company.vn"
                }
                """;

        mvc.perform(put("/api/v1/notifications/preferences")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(reqBody)
                        .with(as(userId, NO_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.emailEnabled").value(true))
                .andExpect(jsonPath("$.pushEnabled").value(false))
                .andExpect(jsonPath("$.customEmail").value("inspector_lead@company.vn"))
                .andExpect(jsonPath("$.resolvedEmail").value("inspector_lead@company.vn"));
    }

    /** Thứ tự email: tự nhập → email tài khoản → email nhân viên → tên đăng nhập nếu là email; không bịa @ksvh.vn. */
    @Test
    void resolvedEmailFollowsPriorityAndNeverInventsAddress() throws Exception {
        long userId = insertUser("notif_email_user", RoleCodes.KSVH_INSPECTOR);
        resolvedEmail(userId, null);

        jdbc.update("""
                INSERT INTO employees (employee_code, full_name, email, user_id, active, created_at, updated_at)
                VALUES (?, 'NV Thử', 'nhanvien@company.vn', ?, true, now(), now())
                """, "NV_" + suffix, userId);
        resolvedEmail(userId, "nhanvien@company.vn");

        jdbc.update("UPDATE users SET email = 'taikhoan@company.vn' WHERE id = ?", userId);
        em.clear(); // bỏ entity User đã cache trong giao dịch test
        resolvedEmail(userId, "taikhoan@company.vn");
    }

    private void resolvedEmail(long userId, String expected) throws Exception {
        var result = mvc.perform(get("/api/v1/notifications/preferences").with(as(userId, NO_PERMS)))
                .andExpect(status().isOk());
        if (expected == null) {
            result.andExpect(jsonPath("$.resolvedEmail").doesNotExist());
        } else {
            result.andExpect(jsonPath("$.resolvedEmail").value(expected));
        }
    }

    @Test
    void testDispatchCreatedWhenNotificationCreated() {
        long userId = insertUser("dispatch_user", RoleCodes.STORE_MANAGER);
        jdbc.update("UPDATE users SET email = 'dispatch_user@company.vn' WHERE id = ?", userId);

        // Tạo thông báo
        var n = notificationService.create(
                userId,
                NotificationType.FINDING_M4_ALERT,
                "CẢNH BÁO SỰ CỐ M4",
                "Phát hiện lỗi vi phạm mức nghiêm trọng M4",
                "/admin/inspections/findings?id=999"
        );

        // Dispatch đồng bộ kiểm tra
        dispatchService.dispatchSync(userId, n.getId(), "CẢNH BÁO SỰ CỐ M4", "Nội dung sự cố", "/admin");

        List<NotificationDispatch> dispatches = dispatchRepository.findAll().stream()
                .filter(d -> d.getUserId().equals(userId))
                .toList();

        assertThat(dispatches).isNotEmpty();
        NotificationDispatch emailDispatch = dispatches.stream()
                .filter(d -> "EMAIL".equals(d.getChannel()))
                .findFirst()
                .orElse(null);

        assertThat(emailDispatch).isNotNull();
        assertThat(emailDispatch.getStatus()).isEqualTo("SENT");
        assertThat(emailDispatch.getContent()).contains("KSVH QC SYSTEM");
        assertThat(emailDispatch.getContent()).contains("Xem chi tiết trên hệ thống");
    }

    @Test
    void testDispatchCreatedAfterCommit() throws Exception {
        org.springframework.transaction.PlatformTransactionManager tm = context.getBean(org.springframework.transaction.PlatformTransactionManager.class);
        org.springframework.transaction.support.TransactionTemplate tx = new org.springframework.transaction.support.TransactionTemplate(
                tm, new org.springframework.transaction.support.DefaultTransactionDefinition(org.springframework.transaction.TransactionDefinition.PROPAGATION_REQUIRES_NEW));

        long[] ids = new long[2];
        tx.executeWithoutResult(status -> {
            long uid = insertUser("commit_notif_user_" + System.currentTimeMillis(), RoleCodes.STORE_MANAGER);
            jdbc.update("UPDATE users SET email = 'commit_user@company.vn' WHERE id = ?", uid);
            var n = notificationService.create(
                    uid,
                    NotificationType.FINDING_M4_ALERT,
                    "CẢNH BÁO M4 COMMIT",
                    "Chi tiết cảnh báo sau commit",
                    "/admin/inspections/findings?id=123"
            );
            ids[0] = uid;
            ids[1] = n.getId();
        });

        long userId = ids[0];
        long notifId = ids[1];
        assertThat(notifId).isPositive();

        boolean found = false;
        for (int i = 0; i < 30; i++) {
            List<NotificationDispatch> dispatches = dispatchRepository.findAll().stream()
                    .filter(d -> d.getNotificationId().equals(notifId))
                    .toList();
            if (!dispatches.isEmpty()) {
                found = true;
                assertThat(dispatches).anyMatch(d -> "EMAIL".equals(d.getChannel()) && "SENT".equals(d.getStatus()));
                break;
            }
            Thread.sleep(100);
        }
        assertThat(found).isTrue();

        tx.executeWithoutResult(status -> {
            jdbc.update("DELETE FROM notification_dispatches WHERE notification_id = ?", notifId);
            jdbc.update("DELETE FROM notifications WHERE id = ?", notifId);
            jdbc.update("DELETE FROM user_roles WHERE user_id = ?", userId);
            jdbc.update("DELETE FROM users WHERE id = ?", userId);
        });
    }

    @Test
    void testRetryFailedDispatches() {
        long userId = insertUser("retry_user", RoleCodes.KSVH_MANAGER);

        var n = notificationService.create(
                userId,
                NotificationType.PLAN_APPROVED,
                "Kế hoạch được duyệt",
                "Kế hoạch đã được duyệt",
                "/admin/inspections/plans"
        );

        NotificationDispatch failedDispatch = new NotificationDispatch(
                n.getId(), userId, "EMAIL", "retry@test.vn", "Tiêu đề test retry", "<p>Nội dung</p>");
        failedDispatch.markFailed("Simulated network timeout");
        dispatchRepository.save(failedDispatch);

        assertThat(failedDispatch.getRetryCount()).isEqualTo(1);
        assertThat(failedDispatch.getStatus()).isEqualTo("FAILED");

        // Chạy job retry
        dispatchService.retryFailedDispatches();

        NotificationDispatch afterRetry = dispatchRepository.findById(failedDispatch.getId()).orElseThrow();
        assertThat(afterRetry.getStatus()).isEqualTo("SENT");
        assertThat(afterRetry.getLastError()).isNull();
    }
}
