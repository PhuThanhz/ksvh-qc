package vn.ksvh.qc.notification.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;

public record NotificationPreferenceRequest(
        boolean emailEnabled,
        boolean pushEnabled,
        @Email(message = "Email không đúng định dạng")
        @Size(max = 150, message = "Email tối đa 150 ký tự")
        String customEmail
) {}
