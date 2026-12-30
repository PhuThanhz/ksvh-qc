package vn.ksvh.qc.notification.telegram;

import io.swagger.v3.oas.annotations.media.Schema;

import java.time.Instant;

public record TelegramGroupStatusResponse(
        TelegramGroupPurpose purpose,
        String name,
        boolean available,
        boolean connected,
        boolean botRemoved,
        @Schema(nullable = true) String title,
        @Schema(nullable = true) Instant linkedAt,
        @Schema(nullable = true) Instant lastSuccessAt
) {}
