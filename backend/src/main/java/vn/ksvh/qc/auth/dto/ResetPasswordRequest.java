package vn.ksvh.qc.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Đặt lại mật khẩu bằng mã 6 số gửi qua email. Quy tắc mật khẩu mới giống đổi mật khẩu. */
public record ResetPasswordRequest(
        @NotBlank(message = "Vui lòng nhập tên đăng nhập")
        @Size(max = 50, message = "Tên đăng nhập tối đa 50 ký tự")
        String username,
        @NotBlank(message = "Vui lòng nhập mã xác nhận")
        @Pattern(regexp = "^\\d{6}$", message = "Mã xác nhận gồm 6 chữ số")
        String code,
        @NotBlank(message = "Vui lòng nhập mật khẩu mới")
        @Size(min = 8, max = 128, message = "Mật khẩu 8–128 ký tự")
        @Pattern(regexp = "^(?=.*[A-Za-z])(?=.*\\d).+$", message = "Mật khẩu phải có cả chữ và số")
        String newPassword) {
}
