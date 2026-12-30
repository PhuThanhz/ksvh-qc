package vn.ksvh.qc.media.api;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;

/** Quản trị xin link tải ảnh đại diện cho một tài khoản hoặc nhân viên. */
public record AvatarUploadRequest(
        @NotBlank(message = "Thiếu định dạng ảnh")
        @Pattern(regexp = "image/(jpeg|png|webp)", message = "Ảnh đại diện chỉ nhận JPEG, PNG hoặc WEBP")
        String contentType,
        @Positive(message = "Dung lượng ảnh phải lớn hơn 0") long sizeBytes) {
}
