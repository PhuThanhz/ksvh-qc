package vn.ksvh.qc.notification.telegram;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import vn.ksvh.qc.security.CurrentUser;
import vn.ksvh.qc.security.permission.PermissionCodes;

import java.util.List;

@RestController
@RequestMapping("/api/v1/notifications/telegram/groups")
@PreAuthorize("hasAuthority('" + PermissionCodes.SYSTEM_CONFIG + "')")
@RequiredArgsConstructor
@Tag(name = "Notifications")
public class TelegramGroupController {

    private final TelegramGroupService groups;

    @GetMapping
    @Operation(summary = "Xem trạng thái các nhóm Telegram")
    public List<TelegramGroupStatusResponse> listGroups() {
        return groups.list();
    }

    @PostMapping("/{purpose}/link")
    @Operation(summary = "Tạo đường dẫn kết nối nhóm Telegram dùng một lần")
    public TelegramLinkResponse linkGroup(@PathVariable TelegramGroupPurpose purpose, @AuthenticationPrincipal Jwt jwt) {
        return groups.createLink(purpose, CurrentUser.from(jwt).id());
    }

    @DeleteMapping("/{purpose}/link")
    @Operation(summary = "Ngắt kết nối nhóm Telegram")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unlinkGroup(@PathVariable TelegramGroupPurpose purpose) {
        groups.unlink(purpose);
    }

    @PostMapping("/{purpose}/test")
    @Operation(summary = "Gửi tin thử tới nhóm Telegram")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void testGroup(@PathVariable TelegramGroupPurpose purpose) {
        groups.sendTest(purpose);
    }
}
