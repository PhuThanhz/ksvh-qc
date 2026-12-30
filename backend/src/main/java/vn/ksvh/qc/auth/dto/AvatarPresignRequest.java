package vn.ksvh.qc.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;

public record AvatarPresignRequest(
        @NotBlank(message = "Thiếu định dạng ảnh")
        @Pattern(regexp = "image/(jpeg|png|webp)", message = "Ảnh đại diện chỉ nhận JPEG, PNG hoặc WEBP")
        String contentType,
        @Positive(message = "Dung lượng ảnh phải lớn hơn 0") long sizeBytes) {
}
