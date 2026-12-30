package vn.ksvh.qc.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AvatarUpdateRequest(
        @NotBlank(message = "Thiếu ảnh đại diện") @Size(max = 200, message = "Ảnh đại diện không hợp lệ") String objectKey) {
}
