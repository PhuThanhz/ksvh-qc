package vn.ksvh.qc.employee.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Mã chức danh do server tự sinh, không nhận từ client. */
public record JobTitleRequest(
        @NotBlank(message = "Vui lòng nhập tên chức danh")
        @Size(max = 150, message = "Tên chức danh tối đa 150 ký tự")
        String name,

        boolean active) {
}
