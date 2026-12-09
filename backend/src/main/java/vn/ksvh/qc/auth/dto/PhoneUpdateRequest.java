package vn.ksvh.qc.auth.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Tự sửa số điện thoại trong hồ sơ nhân viên; để trống = xoá. Quy tắc giống màn quản lý nhân viên. */
public record PhoneUpdateRequest(
        @Schema(nullable = true)
        @Size(max = 20, message = "Số điện thoại tối đa 20 ký tự")
        @Pattern(regexp = "^[0-9 +().-]*$", message = "Số điện thoại chỉ gồm số và các ký tự + ( ) . -")
        String phone) {
}
