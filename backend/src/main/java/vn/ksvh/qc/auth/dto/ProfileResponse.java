package vn.ksvh.qc.auth.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import vn.ksvh.qc.employee.api.EmployeeProfile;

import java.util.List;

/**
 * Hồ sơ cá nhân của người đang đăng nhập.
 * {@code resetEmail}: địa chỉ sẽ nhận mã "Quên mật khẩu" (email tài khoản, nếu trống thì email hồ sơ nhân viên).
 */
public record ProfileResponse(
        Long userId,
        String username,
        String fullName,
        @Schema(nullable = true) String email,
        @Schema(nullable = true) String resetEmail,
        List<String> roles,
        @Schema(nullable = true) EmployeeInfo employee,
        @Schema(nullable = true) String avatarKey) {

    public record EmployeeInfo(
            String employeeCode,
            String fullName,
            @Schema(nullable = true) String jobTitle,
            @Schema(nullable = true) String orgUnitName,
            @Schema(nullable = true) String phone,
            @Schema(nullable = true) String email) {

        public static EmployeeInfo from(EmployeeProfile p) {
            return p == null ? null : new EmployeeInfo(p.employeeCode(), p.fullName(), p.jobTitle(), p.orgUnitName(), p.phone(), p.email());
        }
    }
}
