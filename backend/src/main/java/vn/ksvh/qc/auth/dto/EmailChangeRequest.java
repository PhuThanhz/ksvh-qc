package vn.ksvh.qc.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Bước 1 đổi email: nhập email mới + mật khẩu hiện tại; server gửi mã 6 số tới email mới. */
public record EmailChangeRequest(
        @NotBlank(message = "Vui lòng nhập email mới")
        @Email(message = "Email không đúng định dạng")
        @Size(max = 254, message = "Email tối đa 254 ký tự")
        String newEmail,
        @NotBlank(message = "Vui lòng nhập mật khẩu hiện tại")
        String currentPassword) {
}
