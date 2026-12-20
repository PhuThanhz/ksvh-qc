package vn.ksvh.qc.media.api;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Gắn ảnh vừa tải lên vào tài khoản hoặc nhân viên. */
public record AvatarKeyRequest(
        @NotBlank(message = "Thiếu ảnh đại diện") @Size(max = 200, message = "Ảnh đại diện không hợp lệ") String objectKey) {
}
