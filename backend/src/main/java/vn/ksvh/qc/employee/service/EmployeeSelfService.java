package vn.ksvh.qc.employee.service;

import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.ksvh.qc.employee.api.EmployeeProfile;
import vn.ksvh.qc.employee.api.EmployeeSelfServiceApi;
import vn.ksvh.qc.employee.domain.Employee;
import vn.ksvh.qc.employee.domain.EmployeeRepository;
import vn.ksvh.qc.organization.api.OrgUnitLookupApi;
import vn.ksvh.qc.organization.api.OrgUnitRef;
import vn.ksvh.qc.shared.audit.AuditLogEvent;
import vn.ksvh.qc.shared.error.BusinessException;
import vn.ksvh.qc.shared.error.ErrorCode;

import java.util.List;
import java.util.Objects;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class EmployeeSelfService implements EmployeeSelfServiceApi {

    private final EmployeeRepository employeeRepository;
    private final JobTitleService jobTitles;
    private final OrgUnitLookupApi orgUnits;
    private final ApplicationEventPublisher events;

    @Override
    @Transactional(readOnly = true)
    public Optional<EmployeeProfile> findProfileByUserId(Long userId) {
        return employeeRepository.findByUserId(userId).map(this::toProfile);
    }

    @Override
    @Transactional
    public EmployeeProfile updateOwnPhone(Long userId, String phone) {
        Employee e = employeeRepository.findByUserId(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.ACCOUNT_NO_EMPLOYEE_PROFILE,
                        "Tài khoản chưa liên kết hồ sơ nhân viên, hãy nhờ Quản trị nghiệp vụ cập nhật"));
        String normalized = phone == null || phone.isBlank() ? null : phone.trim();
        if (!Objects.equals(normalized, e.getPhone())) {
            String old = e.getPhone();
            e.setPhone(normalized);
            e.setUpdatedBy(userId);
            events.publishEvent(AuditLogEvent.of(userId, "EMPLOYEE_PHONE_SELF", "EMPLOYEE", e.getEmployeeCode(),
                    "Tự cập nhật số điện thoại: %s → %s".formatted(old == null ? "(trống)" : old,
                            normalized == null ? "(trống)" : normalized)));
        }
        return toProfile(e);
    }

    private EmployeeProfile toProfile(Employee e) {
        OrgUnitRef unit = e.getOrgUnitId() == null ? null : orgUnits.findRefs(List.of(e.getOrgUnitId())).get(e.getOrgUnitId());
        String title = e.getJobTitleId() == null ? e.getLegacyJobTitle()
                : jobTitles.names(List.of(e.getJobTitleId())).get(e.getJobTitleId());
        return new EmployeeProfile(e.getEmployeeCode(), e.getFullName(), title,
                unit == null ? null : unit.name(), e.getPhone(), e.getEmail());
    }
}
