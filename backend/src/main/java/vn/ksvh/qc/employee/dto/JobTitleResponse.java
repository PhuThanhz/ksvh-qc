package vn.ksvh.qc.employee.dto;

import vn.ksvh.qc.employee.domain.JobTitle;

import java.time.Instant;

public record JobTitleResponse(
        Long id,
        String code,
        String name,
        long employeeCount,
        boolean active,
        Instant createdAt,
        Instant updatedAt) {

    public static JobTitleResponse from(JobTitle t, long employeeCount) {
        return new JobTitleResponse(t.getId(), t.getCode(), t.getName(), employeeCount,
                t.isActive(), t.getCreatedAt(), t.getUpdatedAt());
    }
}
