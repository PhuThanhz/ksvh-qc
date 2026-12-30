package vn.ksvh.qc.employee.web;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import vn.ksvh.qc.employee.dto.JobTitleRequest;
import vn.ksvh.qc.employee.dto.JobTitleResponse;
import vn.ksvh.qc.employee.service.JobTitleService;
import vn.ksvh.qc.security.permission.PermissionCodes;
import vn.ksvh.qc.shared.web.ApiPaths;
import vn.ksvh.qc.shared.web.PageResponse;

/** Danh mục chức danh; dùng chung quyền với hồ sơ nhân viên. */
@RestController
@RequestMapping(ApiPaths.V1 + "/job-titles")
@RequiredArgsConstructor
public class JobTitleController {

    private static final String CAN_READ = "hasAuthority('" + PermissionCodes.EMPLOYEE_READ + "')";
    private static final String CAN_MANAGE = "hasAuthority('" + PermissionCodes.EMPLOYEE_MANAGE + "')";

    private final JobTitleService jobTitleService;

    @GetMapping
    @PreAuthorize(CAN_READ)
    public PageResponse<JobTitleResponse> search(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Boolean active,
            @ParameterObject @PageableDefault(size = 20, sort = "name", direction = Sort.Direction.ASC)
            Pageable pageable) {
        return jobTitleService.search(keyword, active, pageable);
    }

    @GetMapping("/{id}")
    @PreAuthorize(CAN_READ)
    public JobTitleResponse get(@PathVariable Long id) {
        return jobTitleService.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(CAN_MANAGE)
    public JobTitleResponse create(@Valid @RequestBody JobTitleRequest request) {
        return jobTitleService.create(request);
    }

    @PutMapping("/{id}")
    @PreAuthorize(CAN_MANAGE)
    public JobTitleResponse update(@PathVariable Long id, @Valid @RequestBody JobTitleRequest request) {
        return jobTitleService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize(CAN_MANAGE)
    public void delete(@PathVariable Long id) {
        jobTitleService.delete(id);
    }
}
