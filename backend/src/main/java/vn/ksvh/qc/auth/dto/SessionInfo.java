package vn.ksvh.qc.auth.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import java.time.Instant;

/**
 * Một lần đăng nhập còn hiệu lực (một thiết bị / trình duyệt).
 * {@code id} là mã lần đăng nhập (family), không phải token. {@code current} = thiết bị đang gọi API.
 */
public record SessionInfo(
        String id,
        @Schema(nullable = true) String userAgent,
        @Schema(nullable = true) String ipAddress,
        Instant signedInAt,
        Instant lastActiveAt,
        boolean current) {
}
