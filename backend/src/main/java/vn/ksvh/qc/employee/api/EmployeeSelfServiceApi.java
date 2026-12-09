package vn.ksvh.qc.employee.api;

import java.util.Optional;

/** Người dùng tự xem / cập nhật hồ sơ nhân viên đã liên kết với tài khoản của mình. */
public interface EmployeeSelfServiceApi {

    Optional<EmployeeProfile> findProfileByUserId(Long userId);

    /**
     * Tự sửa số điện thoại (null = xoá). Ghi nhật ký kiểm toán.
     * Ném lỗi ACCOUNT_NO_EMPLOYEE_PROFILE nếu tài khoản chưa liên kết hồ sơ nhân viên.
     */
    EmployeeProfile updateOwnPhone(Long userId, String phone);
}
