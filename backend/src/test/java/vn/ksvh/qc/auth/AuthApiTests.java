package vn.ksvh.qc.auth;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import vn.ksvh.qc.auth.service.LoginAttemptService;
import vn.ksvh.qc.security.permission.RoleCodes;
import vn.ksvh.qc.support.ApiTestSupport;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AuthApiTests extends ApiTestSupport {

    @Autowired
    private LoginAttemptService loginAttemptService;

    private String testUsername;
    private long testUserId;

    @BeforeEach
    void setUp() {
        testUsername = "auth_user_" + suffix.toLowerCase();
        testUserId = insertUser(testUsername, "Password@123", RoleCodes.KSVH_INSPECTOR);
        loginAttemptService.clear(testUsername, "127.0.0.1");
    }

    @Test
    void testSuccessfulLogin() throws Exception {
        mvc.perform(withJson(post("/api/v1/auth/login"), Map.of(
                        "username", testUsername,
                        "password", "Password@123"
                )))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.user.username").value(testUsername));
    }

    @Test
    void testFailedLoginAndLockoutOnSixthAttempt() throws Exception {
        // 5 lần đầu thử sai mật khẩu -> 401 UNAUTHORIZED
        for (int i = 1; i <= 5; i++) {
            mvc.perform(withJson(post("/api/v1/auth/login"), Map.of(
                            "username", testUsername,
                            "password", "WrongPassword"
                    )))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.code").value("AUTH_INVALID_CREDENTIALS"));
        }

        // Lần thứ 6 bị chặn ngay -> 429 TOO_MANY_REQUESTS và mã AUTH_ACCOUNT_LOCKED
        mvc.perform(withJson(post("/api/v1/auth/login"), Map.of(
                        "username", testUsername,
                        "password", "WrongPassword"
                )))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code").value("AUTH_ACCOUNT_LOCKED"))
                .andExpect(jsonPath("$.detail").value(org.hamcrest.Matchers.containsString("bị tạm khoá")));

        // Kiểm tra audit log đã ghi nhận sự kiện LOGIN_LOCKOUT
        Integer count = jdbc.queryForObject(
                "SELECT count(*) FROM audit_logs WHERE action = 'LOGIN_LOCKOUT' AND target_id = ?",
                Integer.class, testUsername
        );
        assertThat(count).isGreaterThanOrEqualTo(1);
    }

    /** Không có mật khẩu "vạn năng": chỉ đúng mật khẩu của tài khoản mới đăng nhập được. */
    @Test
    void login_rejectsWellKnownPasswordsThatAreNotTheAccountPassword() throws Exception {
        for (String guess : new String[]{"123456", "admin123", "admin", "Admin@123", "inspector@123", "store@123"}) {
            loginAttemptService.clear(testUsername, "127.0.0.1");
            login(guess)
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.code").value("AUTH_INVALID_CREDENTIALS"));
        }
    }

    @Test
    void changePassword_success_revokesOldSessionsAndIssuesNewOne() throws Exception {
        login("Password@123").andExpect(status().isOk());

        mvc.perform(withJson(post("/api/v1/auth/change-password"), Map.of(
                        "currentPassword", "Password@123",
                        "newPassword", "NewPass456"
                )).with(as(testUserId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andExpect(header().string("Set-Cookie", org.hamcrest.Matchers.containsString("HttpOnly")));

        // Phiên cũ bị thu hồi, chỉ còn đúng 1 phiên mới của thiết bị vừa đổi
        Integer active = jdbc.queryForObject(
                "SELECT count(*) FROM refresh_tokens WHERE user_id = ? AND revoked_at IS NULL", Integer.class, testUserId);
        assertThat(active).isEqualTo(1);

        login("Password@123").andExpect(status().isUnauthorized());
        login("NewPass456").andExpect(status().isOk());

        Integer audit = jdbc.queryForObject(
                "SELECT count(*) FROM audit_logs WHERE action = 'USER_CHANGE_PASSWORD' AND target_id = ?",
                Integer.class, testUsername);
        assertThat(audit).isEqualTo(1);
    }

    @Test
    void changePassword_wrongCurrentPassword_rejected() throws Exception {
        mvc.perform(withJson(post("/api/v1/auth/change-password"), Map.of(
                        "currentPassword", "WrongPass1",
                        "newPassword", "NewPass456"
                )).with(as(testUserId)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("AUTH_WRONG_PASSWORD"));

        login("Password@123").andExpect(status().isOk());
    }

    @Test
    void changePassword_sameAsCurrent_rejected() throws Exception {
        mvc.perform(withJson(post("/api/v1/auth/change-password"), Map.of(
                        "currentPassword", "Password@123",
                        "newPassword", "Password@123"
                )).with(as(testUserId)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("AUTH_PASSWORD_UNCHANGED"));
    }

    @Test
    void changePassword_weakNewPassword_rejected() throws Exception {
        mvc.perform(withJson(post("/api/v1/auth/change-password"), Map.of(
                        "currentPassword", "Password@123",
                        "newPassword", "short"
                )).with(as(testUserId)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));
    }

    @Test
    void changePassword_requiresAuthentication() throws Exception {
        mvc.perform(withJson(post("/api/v1/auth/change-password"), Map.of(
                        "currentPassword", "Password@123",
                        "newPassword", "NewPass456"
                )))
                .andExpect(status().isUnauthorized());
    }

    private org.springframework.test.web.servlet.ResultActions login(String password) throws Exception {
        return mvc.perform(withJson(post("/api/v1/auth/login"), Map.of(
                "username", testUsername,
                "password", password
        )));
    }

    private long insertUser(String username, String password, String roleCode) {
        Long id = jdbc.queryForObject("""
                INSERT INTO users (username, password_hash, full_name, active)
                VALUES (?, '{noop}' || ?, 'Test User', true) RETURNING id
                """, Long.class, username, password);
        jdbc.update("INSERT INTO user_roles (user_id, role_id) SELECT ?, id FROM roles WHERE code = ?", id, roleCode);
        return id;
    }
}
