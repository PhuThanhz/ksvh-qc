package vn.ksvh.qc.auth;

import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.event.ApplicationEvents;
import org.springframework.test.context.event.RecordApplicationEvents;
import org.springframework.test.web.servlet.ResultActions;
import vn.ksvh.qc.auth.service.LoginAttemptService;
import vn.ksvh.qc.auth.service.PasswordResetService;
import vn.ksvh.qc.security.permission.PermissionCodes;
import vn.ksvh.qc.security.permission.RoleCodes;
import vn.ksvh.qc.support.ApiTestSupport;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@RecordApplicationEvents
class PasswordResetApiTests extends ApiTestSupport {

    @Autowired
    private ApplicationEvents events;

    @Autowired
    private LoginAttemptService loginAttempts;

    @Autowired
    private EntityManager em;

    private String username;
    private long userId;

    @BeforeEach
    void setUp() {
        username = "reset_user_" + suffix;
        userId = jdbc.queryForObject("""
                INSERT INTO users (username, password_hash, full_name, email, active)
                VALUES (?, '{noop}OldPass123', 'Người Thử', ?, true) RETURNING id
                """, Long.class, username, username + "@example.com");
        jdbc.update("INSERT INTO user_roles (user_id, role_id) SELECT ?, id FROM roles WHERE code = ?",
                userId, RoleCodes.KSVH_INSPECTOR);
        loginAttempts.clear(username, "127.0.0.1");
    }

    @Test
    void sameResponseForExistingNoEmailAndUnknownAccounts() throws Exception {
        String noEmail = "reset_noemail_" + suffix;
        insertUser(noEmail, RoleCodes.KSVH_INSPECTOR);

        for (String name : List.of(username, noEmail, "khong_ton_tai_" + suffix)) {
            forgot(name)
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.resendAfterSeconds").value(60))
                    .andExpect(jsonPath("$.codeTtlMinutes").value(10));
        }
        // Chỉ tài khoản có email mới thực sự được gửi mã
        assertThat(issued()).extracting(PasswordResetService.ResetCodeIssued::email)
                .containsExactly(username + "@example.com");
        Integer stored = jdbc.queryForObject("SELECT count(*) FROM password_reset_codes WHERE user_id = ?", Integer.class, userId);
        assertThat(stored).isEqualTo(1);
    }

    @Test
    void validCodeResetsPasswordRevokesSessionsAndCannotBeReused() throws Exception {
        jdbc.update("""
                INSERT INTO refresh_tokens (user_id, token_hash, family_id, expires_at, family_expires_at)
                VALUES (?, md5(random()::text) || md5(random()::text), gen_random_uuid(), now() + interval '1 day', now() + interval '1 day')
                """, userId);
        String code = requestCode();

        reset(code, "NewPass456").andExpect(status().isNoContent());

        Integer active = jdbc.queryForObject(
                "SELECT count(*) FROM refresh_tokens WHERE user_id = ? AND revoked_at IS NULL", Integer.class, userId);
        assertThat(active).isZero();
        login("OldPass123").andExpect(status().isUnauthorized());
        loginAttempts.clear(username, "127.0.0.1");
        login("NewPass456").andExpect(status().isOk());

        reset(code, "Another789").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("AUTH_RESET_CODE_INVALID"));
        Integer audit = jdbc.queryForObject(
                "SELECT count(*) FROM audit_logs WHERE action = 'USER_PASSWORD_RESET_SELF' AND target_id = ?",
                Integer.class, username);
        assertThat(audit).isEqualTo(1);
    }

    @Test
    void codeIsRevokedAfterFiveWrongAttempts() throws Exception {
        String code = requestCode();
        String wrong = code.equals("000000") ? "111111" : "000000";
        for (int i = 0; i < PasswordResetService.MAX_ATTEMPTS; i++) {
            reset(wrong, "NewPass456").andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.code").value("AUTH_RESET_CODE_INVALID"));
        }
        // Đúng mã nhưng đã bị huỷ
        reset(code, "NewPass456").andExpect(status().isBadRequest());
        login("OldPass123").andExpect(status().isOk());
    }

    @Test
    void expiredCodeRejected() throws Exception {
        String code = requestCode();
        sql("UPDATE password_reset_codes SET expires_at = now() - interval '1 second' WHERE user_id = ?", userId);
        reset(code, "NewPass456").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("AUTH_RESET_CODE_INVALID"));
    }

    @Test
    void resendWithinCooldownDoesNotIssueNewCodeAndOnlyLatestCodeWorks() throws Exception {
        String first = requestCode();
        forgot(username).andExpect(status().isOk());
        assertThat(issued()).hasSize(1);

        // Hết thời gian chờ → mã mới, mã cũ bị huỷ
        sql("UPDATE password_reset_codes SET created_at = created_at - interval '2 minutes' WHERE user_id = ?", userId);
        forgot(username).andExpect(status().isOk());
        assertThat(issued()).hasSize(2);
        String second = issued().get(1).code();

        if (!first.equals(second)) {
            reset(first, "NewPass456").andExpect(status().isBadRequest());
        }
        reset(second, "NewPass456").andExpect(status().isNoContent());
    }

    @Test
    void atMostFiveCodesPerHour() throws Exception {
        for (int i = 0; i < 7; i++) {
            forgot(username).andExpect(status().isOk());
            sql("UPDATE password_reset_codes SET created_at = created_at - interval '61 seconds' WHERE user_id = ?", userId);
        }
        assertThat(issued()).hasSize(PasswordResetService.MAX_CODES_PER_HOUR);
    }

    @Test
    void weakPasswordAndMalformedCodeRejected() throws Exception {
        String code = requestCode();
        reset(code, "short").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));
        reset("12ab", "NewPass456").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));
    }

    /** Tài khoản chưa khai báo email → dùng email hồ sơ nhân viên đã liên kết. */
    @Test
    void fallsBackToEmployeeEmail() throws Exception {
        String name = "reset_emp_" + suffix;
        long id = insertUser(name, RoleCodes.KSVH_INSPECTOR);
        jdbc.update("""
                INSERT INTO employees (employee_code, full_name, email, user_id, active, created_at, updated_at)
                VALUES (?, 'NV Thử', ?, ?, true, now(), now())
                """, "NV_" + suffix, name + "@nhanvien.vn", id);

        forgot(name).andExpect(status().isOk());
        assertThat(issued()).extracting(PasswordResetService.ResetCodeIssued::email).containsExactly(name + "@nhanvien.vn");
    }

    @Test
    void inactiveAccountGetsNoCode() throws Exception {
        sql("UPDATE users SET active = false WHERE id = ?", userId);
        forgot(username).andExpect(status().isOk());
        assertThat(issued()).isEmpty();
    }

    @Test
    void adminCanSetEmailAndDuplicateEmailIsRejected() throws Exception {
        String other = "reset_other_" + suffix;
        long otherId = insertUser(other, RoleCodes.KSVH_INSPECTOR);
        String[] admin = {PermissionCodes.USER_READ, PermissionCodes.USER_MANAGE};
        long adminId = insertUser("reset_admin_" + suffix, RoleCodes.SYSTEM_ADMIN);

        mvc.perform(withJson(put("/api/v1/users/" + otherId), Map.of(
                        "fullName", "Khác", "email", "New." + suffix + "@Example.com",
                        "roles", List.of(RoleCodes.KSVH_INSPECTOR), "active", true)).with(as(adminId, admin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("new." + suffix + "@example.com"));

        mvc.perform(withJson(put("/api/v1/users/" + otherId), Map.of(
                        "fullName", "Khác", "email", username.toUpperCase() + "@EXAMPLE.COM",
                        "roles", List.of(RoleCodes.KSVH_INSPECTOR), "active", true)).with(as(adminId, admin)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("USER_EMAIL_TAKEN"));

        mvc.perform(withJson(put("/api/v1/users/" + otherId), Map.of(
                        "fullName", "Khác", "email", "khong-phai-email",
                        "roles", List.of(RoleCodes.KSVH_INSPECTOR), "active", true)).with(as(adminId, admin)))
                .andExpect(status().isBadRequest());
    }

    /** Sửa DB trực tiếp rồi bỏ cache Hibernate (test chạy chung một transaction). */
    private void sql(String statement, Object... args) {
        em.flush();
        jdbc.update(statement, args);
        em.clear();
    }

    private List<PasswordResetService.ResetCodeIssued> issued() {
        return events.stream(PasswordResetService.ResetCodeIssued.class).toList();
    }

    private String requestCode() throws Exception {
        forgot(username).andExpect(status().isOk());
        List<PasswordResetService.ResetCodeIssued> all = issued();
        assertThat(all).isNotEmpty();
        return all.get(all.size() - 1).code();
    }

    private ResultActions forgot(String name) throws Exception {
        return mvc.perform(withJson(post("/api/v1/auth/forgot-password"), Map.of("username", name)));
    }

    private ResultActions reset(String code, String newPassword) throws Exception {
        return mvc.perform(withJson(post("/api/v1/auth/reset-password"),
                Map.of("username", username, "code", code, "newPassword", newPassword)));
    }

    private ResultActions login(String password) throws Exception {
        return mvc.perform(withJson(post("/api/v1/auth/login"), Map.of("username", username, "password", password)));
    }
}
