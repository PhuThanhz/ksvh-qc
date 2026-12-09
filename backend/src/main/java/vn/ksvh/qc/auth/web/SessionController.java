package vn.ksvh.qc.auth.web;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.util.WebUtils;
import vn.ksvh.qc.auth.dto.RevokeSessionsResponse;
import vn.ksvh.qc.auth.dto.SessionInfo;
import vn.ksvh.qc.auth.service.SessionService;
import vn.ksvh.qc.security.CurrentUser;
import vn.ksvh.qc.shared.web.ApiPaths;

import java.util.List;

/**
 * Thiết bị đang đăng nhập của chính mình. Nằm dưới /auth để trình duyệt gửi kèm cookie refresh
 * (chỉ dùng cookie để nhận ra "thiết bị này"; quyền truy cập vẫn bằng access token).
 */
@RestController
@RequestMapping(ApiPaths.V1 + "/auth/sessions")
@RequiredArgsConstructor
public class SessionController {

    private final SessionService sessions;
    private final RefreshCookies cookies;

    @GetMapping
    public List<SessionInfo> list(@AuthenticationPrincipal Jwt jwt, HttpServletRequest request) {
        return sessions.list(CurrentUser.from(jwt).id(), currentToken(request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> revoke(@AuthenticationPrincipal Jwt jwt, @PathVariable String id, HttpServletRequest request) {
        CurrentUser user = CurrentUser.from(jwt);
        sessions.revoke(user.id(), user.username(), id, currentToken(request));
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/revoke-others")
    public RevokeSessionsResponse revokeOthers(@AuthenticationPrincipal Jwt jwt, HttpServletRequest request) {
        CurrentUser user = CurrentUser.from(jwt);
        return new RevokeSessionsResponse(sessions.revokeOthers(user.id(), user.username(), currentToken(request)));
    }

    private String currentToken(HttpServletRequest request) {
        var cookie = WebUtils.getCookie(request, cookies.name());
        return cookie == null ? null : cookie.getValue();
    }
}
