package vn.ksvh.qc.employee.api;

/** Hồ sơ nhân viên của chính người dùng (trang Hồ sơ cá nhân). */
public record EmployeeProfile(
        String employeeCode,
        String fullName,
        String jobTitle,
        String orgUnitName,
        String phone,
        String email
) {}
