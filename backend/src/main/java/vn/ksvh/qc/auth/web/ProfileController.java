package vn.ksvh.qc.auth.web;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import vn.ksvh.qc.auth.dto.AvatarPresignRequest;
import vn.ksvh.qc.auth.dto.AvatarPresignResponse;
import vn.ksvh.qc.auth.dto.AvatarUpdateRequest;
import vn.ksvh.qc.auth.dto.EmailChangeConfirmRequest;
import vn.ksvh.qc.auth.dto.EmailChangeRequest;
import vn.ksvh.qc.auth.dto.EmailChangeResponse;
import vn.ksvh.qc.auth.dto.PhoneUpdateRequest;
import vn.ksvh.qc.auth.dto.ProfileResponse;
import vn.ksvh.qc.auth.service.ClientInfo;
import vn.ksvh.qc.auth.service.ProfileService;
import vn.ksvh.qc.security.CurrentUser;
import vn.ksvh.qc.shared.web.ApiPaths;

/** Hồ sơ cá nhân: mọi người dùng đã đăng nhập, chỉ thao tác trên tài khoản của chính mình (không cần permission riêng). */
@RestController
@RequestMapping(ApiPaths.V1 + "/account")
@RequiredArgsConstructor
public class ProfileController {

    private final ProfileService profiles;

    @GetMapping("/profile")
    public ProfileResponse profile(@AuthenticationPrincipal Jwt jwt) {
        return profiles.profile(CurrentUser.from(jwt).id());
    }

    /** Bước 1 đổi email: kiểm mật khẩu, gửi mã 6 số tới email mới. */
    @PostMapping("/email/request")
    public EmailChangeResponse requestEmailChange(@AuthenticationPrincipal Jwt jwt,
                                                  @Valid @RequestBody EmailChangeRequest req,
                                                  HttpServletRequest request) {
        return profiles.requestEmailChange(CurrentUser.from(jwt).id(), req.newEmail(), req.currentPassword(),
                new ClientInfo(request.getHeader(HttpHeaders.USER_AGENT), request.getRemoteAddr()));
    }

    /** Bước 2 đổi email: nhập đúng mã thì lưu email mới. */
    @PostMapping("/email/confirm")
    public ProfileResponse confirmEmailChange(@AuthenticationPrincipal Jwt jwt,
                                              @Valid @RequestBody EmailChangeConfirmRequest req) {
        return profiles.confirmEmailChange(CurrentUser.from(jwt).id(), req.code());
    }

    @PutMapping("/phone")
    public ProfileResponse updatePhone(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody PhoneUpdateRequest req) {
        return profiles.updatePhone(CurrentUser.from(jwt).id(), req.phone());
    }

    /** Bước 1 đổi ảnh đại diện: xin link tải ảnh thẳng lên kho (không cần quyền tải ảnh bằng chứng). */
    @PostMapping("/avatar/presign")
    public AvatarPresignResponse presignAvatar(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody AvatarPresignRequest req) {
        return AvatarPresignResponse.from(profiles.presignAvatar(CurrentUser.from(jwt).id(), req.contentType(), req.sizeBytes()));
    }

    /** Bước 2: ảnh đã lên kho thì gắn vào tài khoản. */
    @PutMapping("/avatar")
    public ProfileResponse updateAvatar(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody AvatarUpdateRequest req) {
        return profiles.updateAvatar(CurrentUser.from(jwt).id(), req.objectKey());
    }

    @DeleteMapping("/avatar")
    public ProfileResponse removeAvatar(@AuthenticationPrincipal Jwt jwt) {
        return profiles.removeAvatar(CurrentUser.from(jwt).id());
    }
}
