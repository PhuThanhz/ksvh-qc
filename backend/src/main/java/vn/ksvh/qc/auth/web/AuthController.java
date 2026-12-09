package vn.ksvh.qc.auth.web;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.util.WebUtils;
import vn.ksvh.qc.auth.dto.ChangePasswordRequest;
import vn.ksvh.qc.auth.dto.ForgotPasswordRequest;
import vn.ksvh.qc.auth.dto.ForgotPasswordResponse;
import vn.ksvh.qc.auth.dto.LoginRequest;
import vn.ksvh.qc.auth.dto.ResetPasswordRequest;
import vn.ksvh.qc.auth.dto.SessionResponse;
import vn.ksvh.qc.auth.dto.SessionUser;
import vn.ksvh.qc.auth.service.AuthService;
import vn.ksvh.qc.auth.service.ClientInfo;
import vn.ksvh.qc.auth.service.PasswordResetService;
import vn.ksvh.qc.security.CurrentUser;
import vn.ksvh.qc.shared.error.BusinessException;
import vn.ksvh.qc.shared.error.ErrorCode;
import vn.ksvh.qc.shared.web.ApiPaths;

@RestController
@RequestMapping(ApiPaths.V1 + "/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final PasswordResetService passwordReset;
    private final RefreshCookies cookies;
    private final RefreshRequestGuard guard;

    @PostMapping("/login")
    public ResponseEntity<SessionResponse> login(@Valid @RequestBody LoginRequest req, HttpServletRequest request) {
        AuthService.AuthResult result = authService.login(req.username(), req.password(), client(request));
        return withCookie(result);
    }

    @PostMapping("/refresh")
    public ResponseEntity<SessionResponse> refresh(HttpServletRequest request, HttpServletResponse response) {
        guard.check(request);
        String raw = readCookie(request);
        if (raw == null) {
            throw new BusinessException(ErrorCode.AUTH_SESSION_EXPIRED, "Phiên đăng nhập đã hết hạn");
        }
        try {
            return withCookie(authService.refresh(raw, client(request)));
        } catch (BusinessException e) {
            response.addHeader(HttpHeaders.SET_COOKIE, cookies.clear().toString());
            throw e;
        }
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(HttpServletRequest request) {
        guard.check(request);
        authService.logout(readCookie(request));
        return ResponseEntity.noContent().header(HttpHeaders.SET_COOKIE, cookies.clear().toString()).build();
    }

    /** Quên mật khẩu: gửi mã 6 số tới email của tài khoản (nếu có). Phản hồi luôn giống nhau. */
    @PostMapping("/forgot-password")
    public ForgotPasswordResponse forgotPassword(@Valid @RequestBody ForgotPasswordRequest req, HttpServletRequest request) {
        return passwordReset.requestCode(req.username(), client(request));
    }

    /** Đặt mật khẩu mới bằng mã xác nhận; thành công thì mọi phiên cũ bị thu hồi, người dùng đăng nhập lại. */
    @PostMapping("/reset-password")
    public ResponseEntity<Void> resetPassword(@Valid @RequestBody ResetPasswordRequest req) {
        passwordReset.resetPassword(req.username(), req.code(), req.newPassword());
        return ResponseEntity.noContent().build();
    }

    /** Mọi người dùng đã đăng nhập tự đổi mật khẩu của chính mình (không cần permission riêng). */
    @PostMapping("/change-password")
    public ResponseEntity<SessionResponse> changePassword(@AuthenticationPrincipal Jwt jwt,
                                                          @Valid @RequestBody ChangePasswordRequest req,
                                                          HttpServletRequest request) {
        return withCookie(authService.changePassword(CurrentUser.from(jwt).id(),
                req.currentPassword(), req.newPassword(), client(request)));
    }

    @GetMapping("/me")
    public SessionUser me(@AuthenticationPrincipal Jwt jwt) {
        return authService.me(CurrentUser.from(jwt).id());
    }

    private ResponseEntity<SessionResponse> withCookie(AuthService.AuthResult result) {
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookies.create(result.refreshToken()).toString())
                .body(result.session());
    }

    private String readCookie(HttpServletRequest request) {
        var cookie = WebUtils.getCookie(request, cookies.name());
        return cookie == null || cookie.getValue().isBlank() ? null : cookie.getValue();
    }

    private static ClientInfo client(HttpServletRequest request) {
        return new ClientInfo(request.getHeader(HttpHeaders.USER_AGENT), request.getRemoteAddr());
    }
}
