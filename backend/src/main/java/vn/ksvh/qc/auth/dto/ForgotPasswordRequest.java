package vn.ksvh.qc.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ForgotPasswordRequest(
        @NotBlank(message = "Vui lòng nhập tên đăng nhập")
        @Size(max = 50, message = "Tên đăng nhập tối đa 50 ký tự")
        String username) {
}
