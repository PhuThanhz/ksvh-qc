package vn.ksvh.qc.auth;

import jakarta.persistence.EntityManager;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.event.ApplicationEvents;
import org.springframework.test.context.event.RecordApplicationEvents;
import org.springframework.test.web.servlet.ResultActions;
import vn.ksvh.qc.auth.service.LoginAttemptService;
import vn.ksvh.qc.auth.service.ProfileService;
import vn.ksvh.qc.security.permission.RoleCodes;
import vn.ksvh.qc.shared.util.TokenHashing;
import vn.ksvh.qc.support.ApiTestSupport;

import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@RecordApplicationEvents
class ProfileApiTests extends ApiTestSupport {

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
        username = "profile_user_" + suffix;
        userId = jdbc.queryForObject("""
                INSERT INTO users (username, password_hash, full_name, email, active)
                VALUES (?, '{noop}Secret123', 'Người Hồ Sơ', ?, true) RETURNING id
                """, Long.class, username, username + "@old.vn");
        jdbc.update("INSERT INTO user_roles (user_id, role_id) SELECT ?, id FROM roles WHERE code = ?",
                userId, RoleCodes.KSVH_INSPECTOR);
        loginAttempts.clear(username, "127.0.0.1");
    }

    // ---------- Hồ sơ ----------

    @Test
    void profileShowsAccountAndLinkedEmployee() throws Exception {
        linkEmployee("0901 234 567");
        mvc.perform(get("/api/v1/account/profile").with(as(userId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value(username))
                .andExpect(jsonPath("$.email").value(username + "@old.vn"))
                .andExpect(jsonPath("$.resetEmail").value(username + "@old.vn"))
                .andExpect(jsonPath("$.roles[0]").value(RoleCodes.KSVH_INSPECTOR))
                .andExpect(jsonPath("$.employee.employeeCode").value("NV_" + suffix))
                .andExpect(jsonPath("$.employee.phone").value("0901 234 567"));
    }

    @Test
    void resetEmailFallsBackToEmployeeEmail() throws Exception {
        sql("UPDATE users SET email = NULL WHERE id = ?", userId);
        linkEmployee(null);
        mvc.perform(get("/api/v1/account/profile").with(as(userId)))
                .andExpect(jsonPath("$.email").doesNotExist())
                .andExpect(jsonPath("$.resetEmail").value("nv_" + suffix + "@congty.vn"));
    }

    // ---------- Đổi email ----------

    @Test
    void emailChangeRequiresPasswordAndCodeSentToNewAddress() throws Exception {
        requestEmail("moi@congty.vn", "SaiMatKhau1").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("AUTH_WRONG_PASSWORD"));
        assertThat(codesIssued()).isZero();

        requestEmail("Moi_" + suffix + "@CongTy.vn", "Secret123").andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("moi_" + suffix + "@congty.vn"))
                .andExpect(jsonPath("$.resendAfterSeconds").value(60));
        var issued = events.stream(ProfileService.EmailChangeCodeIssued.class).toList();
        assertThat(issued).singleElement().satisfies(e -> assertThat(e.email()).isEqualTo("moi_" + suffix + "@congty.vn"));

        // Chưa nhập mã thì email chưa đổi
        assertThat(currentEmail()).isEqualTo(username + "@old.vn");

        confirm("000000".equals(issued.get(0).code()) ? "111111" : "000000")
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("ACCOUNT_EMAIL_CODE_INVALID"));
        confirm(issued.get(0).code()).andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("moi_" + suffix + "@congty.vn"));
        assertThat(currentEmail()).isEqualTo("moi_" + suffix + "@congty.vn");

        // Email cũ được báo; mã đã dùng không dùng lại được
        assertThat(events.stream(ProfileService.EmailChangedNotice.class))
                .singleElement().satisfies(n -> assertThat(n.oldEmail()).isEqualTo(username + "@old.vn"));
        confirm(issued.get(0).code()).andExpect(status().isBadRequest());
    }

    @Test
    void rejectsSameOrTakenEmailAndRateLimits() throws Exception {
        requestEmail(username + "@OLD.vn", "Secret123").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("ACCOUNT_EMAIL_UNCHANGED"));

        long other = insertUser("profile_other_" + suffix, RoleCodes.STORE_MANAGER);
        sql("UPDATE users SET email = ? WHERE id = ?", "dachiem_" + suffix + "@congty.vn", other);
        requestEmail("DaChiem_" + suffix + "@congty.vn", "Secret123").andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("USER_EMAIL_TAKEN"));

        requestEmail("a_" + suffix + "@congty.vn", "Secret123").andExpect(status().isOk());
        requestEmail("b_" + suffix + "@congty.vn", "Secret123").andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code").value("ACCOUNT_CODE_COOLDOWN"));
    }

    @Test
    void codeIsRevokedAfterFiveWrongAttempts() throws Exception {
        requestEmail("x_" + suffix + "@congty.vn", "Secret123").andExpect(status().isOk());
        String code = events.stream(ProfileService.EmailChangeCodeIssued.class).findFirst().orElseThrow().code();
        String wrong = code.equals("123456") ? "654321" : "123456";
        for (int i = 0; i < ProfileService.MAX_ATTEMPTS; i++) {
            confirm(wrong).andExpect(status().isBadRequest());
        }
        confirm(code).andExpect(status().isBadRequest());
        assertThat(currentEmail()).isEqualTo(username + "@old.vn");
    }

    // ---------- Số điện thoại ----------

    @Test
    void phoneEditRequiresLinkedEmployeeAndValidFormat() throws Exception {
        putPhone("0909 000 111").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("ACCOUNT_NO_EMPLOYEE_PROFILE"));

        linkEmployee("0901 234 567");
        putPhone("09abc").andExpect(status().isBadRequest());
        putPhone(" 0909 000 111 ").andExpect(status().isOk())
                .andExpect(jsonPath("$.employee.phone").value("0909 000 111"));
        assertThat(jdbc.queryForObject("SELECT phone FROM employees WHERE user_id = ?", String.class, userId))
                .isEqualTo("0909 000 111");
        putPhone("").andExpect(status().isOk()).andExpect(jsonPath("$.employee.phone").doesNotExist());
    }

    // ---------- Ảnh đại diện ----------

    @Test
    void avatarPresignGivesOwnKeyAndChecksTypeAndSize() throws Exception {
        presignAvatar("image/jpeg", 50_000).andExpect(status().isOk())
                .andExpect(jsonPath("$.objectKey").value(org.hamcrest.Matchers.startsWith("avatars/u" + userId + "/")))
                .andExpect(jsonPath("$.uploadUrl").isNotEmpty());
        presignAvatar("image/svg+xml", 50_000).andExpect(status().isBadRequest());
        presignAvatar("image/jpeg", 3 * 1024 * 1024).andExpect(jsonPath("$.code").value("PAYLOAD_TOO_LARGE"));
    }

    @Test
    void avatarCanBeSetShownInProfileAndRemoved() throws Exception {
        String key = avatarKey(userId);
        putAvatar(key).andExpect(status().isOk()).andExpect(jsonPath("$.avatarKey").value(key));
        mvc.perform(get("/api/v1/account/profile").with(as(userId))).andExpect(jsonPath("$.avatarKey").value(key));

        mvc.perform(delete("/api/v1/account/avatar").with(as(userId)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.avatarKey").doesNotExist());
    }

    @Test
    void avatarRejectsForeignExternalOrMissingImage() throws Exception {
        for (String bad : new String[]{avatarKey(userId + 1), "https://evil.example/a.jpg", "photos/2026/11/u" + userId + "/a.jpg"}) {
            putAvatar(bad).andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("AVATAR_INVALID"));
        }
        String missing = avatarKey(userId);
        org.mockito.Mockito.when(objectStore.exists(missing)).thenReturn(false);
        putAvatar(missing).andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("AVATAR_INVALID"));
    }

    // ---------- Thiết bị đang đăng nhập ----------

    @Test
    void listsOwnActiveSessionsAndMarksCurrentDevice() throws Exception {
        String current = session("Chrome trên Mac", false);
        session("Safari trên iPhone", false);
        session("Đã đăng xuất", true);
        long other = insertUser("profile_sess_other_" + suffix, RoleCodes.STORE_MANAGER);
        insertToken(other, UUID.randomUUID(), "raw-other-" + suffix, "Máy người khác", false);

        mvc.perform(get("/api/v1/auth/sessions").with(as(userId)).cookie(rt(current)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].current").value(true))
                .andExpect(jsonPath("$[0].userAgent").value("Chrome trên Mac"))
                .andExpect(jsonPath("$[1].current").value(false));
    }

    @Test
    void revokeOneDeviceOnlyOwnAndNotCurrent() throws Exception {
        String current = session("Máy này", false);
        UUID phone = UUID.randomUUID();
        insertToken(userId, phone, "raw-phone-" + suffix, "Điện thoại", false);
        long other = insertUser("profile_rv_other_" + suffix, RoleCodes.STORE_MANAGER);
        UUID foreign = UUID.randomUUID();
        insertToken(other, foreign, "raw-foreign-" + suffix, "Máy người khác", false);

        mvc.perform(delete("/api/v1/auth/sessions/" + foreign).with(as(userId)).cookie(rt(current)))
                .andExpect(status().isNotFound());
        mvc.perform(delete("/api/v1/auth/sessions/" + familyOf(current)).with(as(userId)).cookie(rt(current)))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("AUTH_SESSION_IS_CURRENT"));
        mvc.perform(delete("/api/v1/auth/sessions/" + phone).with(as(userId)).cookie(rt(current)))
                .andExpect(status().isNoContent());

        assertThat(revoked(phone)).isTrue();
        assertThat(revoked(familyOf(current))).isFalse();
        assertThat(revoked(foreign)).isFalse();
    }

    @Test
    void revokeOthersKeepsCurrentDevice() throws Exception {
        String current = session("Máy này", false);
        String a = session("Máy A", false);
        String b = session("Máy B", false);

        mvc.perform(post("/api/v1/auth/sessions/revoke-others").with(as(userId)).cookie(rt(current)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.revoked").value(2));

        assertThat(revoked(familyOf(current))).isFalse();
        assertThat(revoked(familyOf(a))).isTrue();
        assertThat(revoked(familyOf(b))).isTrue();
    }

    // ---------- Hỗ trợ ----------

    private ResultActions requestEmail(String email, String password) throws Exception {
        return mvc.perform(withJson(post("/api/v1/account/email/request"),
                Map.of("newEmail", email, "currentPassword", password)).with(as(userId)));
    }

    private ResultActions confirm(String code) throws Exception {
        return mvc.perform(withJson(post("/api/v1/account/email/confirm"), Map.of("code", code)).with(as(userId)));
    }

    private ResultActions putPhone(String phone) throws Exception {
        return mvc.perform(withJson(put("/api/v1/account/phone"), Map.of("phone", phone)).with(as(userId)));
    }

    private ResultActions presignAvatar(String contentType, long sizeBytes) throws Exception {
        return mvc.perform(withJson(post("/api/v1/account/avatar/presign"),
                Map.of("contentType", contentType, "sizeBytes", sizeBytes)).with(as(userId)));
    }

    private ResultActions putAvatar(String key) throws Exception {
        return mvc.perform(withJson(put("/api/v1/account/avatar"), Map.of("objectKey", key)).with(as(userId)));
    }

    private static String avatarKey(long uid) {
        return "avatars/u%d/%s.jpg".formatted(uid, UUID.randomUUID());
    }

    private void linkEmployee(String phone) {
        jdbc.update("""
                INSERT INTO employees (employee_code, full_name, email, phone, user_id, active, created_at, updated_at)
                VALUES (?, 'Người Hồ Sơ', ?, ?, ?, true, now(), now())
                """, "NV_" + suffix, "nv_" + suffix + "@congty.vn", phone, userId);
    }

    /** Tạo một lần đăng nhập của user, trả về refresh token gốc. */
    private String session(String userAgent, boolean revokedAlready) {
        String raw = "raw-" + UUID.randomUUID();
        insertToken(userId, UUID.randomUUID(), raw, userAgent, revokedAlready);
        return raw;
    }

    private void insertToken(long uid, UUID family, String raw, String userAgent, boolean revokedAlready) {
        jdbc.update("""
                INSERT INTO refresh_tokens (user_id, token_hash, family_id, expires_at, family_expires_at, revoked_at, user_agent, ip_address)
                VALUES (?, ?, ?, now() + interval '1 day', now() + interval '7 day', CASE WHEN ? THEN now() END, ?, '10.0.0.1')
                """, uid, TokenHashing.sha256Hex(raw), family, revokedAlready, userAgent);
    }

    private UUID familyOf(String raw) {
        return jdbc.queryForObject("SELECT family_id FROM refresh_tokens WHERE token_hash = ?", UUID.class, TokenHashing.sha256Hex(raw));
    }

    private boolean revoked(UUID family) {
        em.flush();
        em.clear();
        return Boolean.TRUE.equals(jdbc.queryForObject(
                "SELECT bool_and(revoked_at IS NOT NULL) FROM refresh_tokens WHERE family_id = ?", Boolean.class, family));
    }

    private static Cookie rt(String raw) {
        return new Cookie("ksvh_rt", raw);
    }

    private long codesIssued() {
        return events.stream(ProfileService.EmailChangeCodeIssued.class).count();
    }

    private String currentEmail() {
        em.flush();
        em.clear();
        return jdbc.queryForObject("SELECT email FROM users WHERE id = ?", String.class, userId);
    }

    private void sql(String statement, Object... args) {
        em.flush();
        jdbc.update(statement, args);
        em.clear();
    }
}
