package vn.ksvh.qc.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

/** Bước 2 đổi email: nhập mã 6 số nhận ở email mới. */
public record EmailChangeConfirmRequest(
        @NotBlank(message = "Vui lòng nhập mã xác nhận")
        @Pattern(regexp = "^\\d{6}$", message = "Mã xác nhận gồm 6 chữ số")
        String code) {
}
