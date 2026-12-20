package vn.ksvh.qc.inspection.web;

import io.swagger.v3.oas.annotations.Parameter;
import vn.ksvh.qc.inspection.domain.PlanView;
import vn.ksvh.qc.inspection.dto.PlanViewCounts;
import vn.ksvh.qc.inspection.service.PlanProgressService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import vn.ksvh.qc.inspection.domain.PlanStatus;
import vn.ksvh.qc.inspection.dto.MyScheduleItemResponse;
import vn.ksvh.qc.inspection.dto.PlanAssignmentRequest;
import vn.ksvh.qc.inspection.dto.PlanCreateRequest;
import vn.ksvh.qc.inspection.dto.PlanRejectRequest;
import vn.ksvh.qc.inspection.dto.PlanResponse;
import vn.ksvh.qc.inspection.dto.PlanUpdateRequest;
import vn.ksvh.qc.inspection.dto.PriorFindingsWarning;
import vn.ksvh.qc.inspection.service.InspectionPlanService;
import vn.ksvh.qc.inspection.service.MyScheduleQueryService;
import vn.ksvh.qc.security.CurrentUser;
import vn.ksvh.qc.security.permission.PermissionCodes;
import vn.ksvh.qc.shared.web.ApiPaths;
import vn.ksvh.qc.shared.web.PageResponse;

import java.util.List;

@RestController
@RequestMapping(ApiPaths.V1 + "/inspection-plans")
@RequiredArgsConstructor
public class InspectionPlanController {

    private final InspectionPlanService service;
    private final MyScheduleQueryService myScheduleQueryService;
    private final PlanProgressService planProgressService;

    /** Lịch công tác cá nhân của Chuyên viên KSVH (hoặc lịch kiểm tra nhà hàng của CHT). */
    @GetMapping("/my-schedule")
    @PreAuthorize("isAuthenticated()")
    public List<MyScheduleItemResponse> mySchedule(
            @RequestParam(required = false) java.time.LocalDate from,
            @RequestParam(required = false) java.time.LocalDate to,
            @AuthenticationPrincipal Jwt jwt) {
        return myScheduleQueryService.getMySchedule(from, to, CurrentUser.from(jwt));
    }

    @GetMapping
    @PreAuthorize("hasAnyAuthority('" + PermissionCodes.PLAN_READ + "')")
    public PageResponse<PlanResponse> search(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) PlanStatus status,
            @RequestParam(required = false) PlanView view,
            @Parameter(description = "Một ngày bất kỳ trong tháng cần xem (theo hạn hoàn thành)")
            @RequestParam(required = false) java.time.LocalDate month,
            @ParameterObject @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return service.search(keyword, status, view, month, pageable);
    }

    /** Số kế hoạch từng tab của trang Kế hoạch. */
    @GetMapping("/view-counts")
    @PreAuthorize("hasAnyAuthority('" + PermissionCodes.PLAN_READ + "')")
    public PlanViewCounts viewCounts() {
        return planProgressService.counts();
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('" + PermissionCodes.PLAN_READ + "')")
    public PlanResponse get(@PathVariable Long id) {
        return service.get(id);
    }

    @GetMapping("/{id}/copyable-assignments")
    @PreAuthorize("hasAnyAuthority('" + PermissionCodes.PLAN_READ + "', '" + PermissionCodes.PLAN_CREATE + "')")
    public List<PlanAssignmentRequest> getCopyableAssignments(@PathVariable Long id) {
        return service.getCopyableAssignments(id);
    }

    /** Lịch đã có của chuyên viên trong khoảng ngày, để cảnh báo trùng lịch (không chặn). */
    @GetMapping("/inspector-schedule")
    @PreAuthorize("hasAnyAuthority('" + PermissionCodes.PLAN_READ + "', '" + PermissionCodes.PLAN_CREATE + "')")
    public List<vn.ksvh.qc.inspection.dto.InspectorScheduleItem> inspectorSchedule(
            @RequestParam java.time.LocalDate from,
            @RequestParam java.time.LocalDate to,
            @RequestParam(required = false) Long excludePlanId) {
        return service.inspectorSchedule(from, to, excludePlanId);
    }

    @GetMapping("/restaurant-warnings")
    @PreAuthorize("hasAnyAuthority('" + PermissionCodes.PLAN_READ + "', '" + PermissionCodes.PLAN_CREATE + "')")
    public PriorFindingsWarning getRestaurantWarning(
            @RequestParam Long restaurantId,
            @RequestParam(required = false) java.time.LocalDate beforeDate) {
        return service.getRestaurantWarning(restaurantId, beforeDate);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyAuthority('" + PermissionCodes.PLAN_CREATE + "')")
    public PlanResponse create(@Valid @RequestBody PlanCreateRequest req, @AuthenticationPrincipal Jwt jwt) {
        return service.create(req, CurrentUser.from(jwt).id());
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('" + PermissionCodes.PLAN_CREATE + "')")
    public PlanResponse update(@PathVariable Long id, @Valid @RequestBody PlanUpdateRequest req, @AuthenticationPrincipal Jwt jwt) {
        return service.update(id, req, CurrentUser.from(jwt).id());
    }

    @PostMapping("/{id}/submit")
    @PreAuthorize("hasAnyAuthority('" + PermissionCodes.PLAN_CREATE + "')")
    public PlanResponse submit(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        return service.submit(id, CurrentUser.from(jwt).id());
    }

    @PostMapping("/{id}/approve")
    @PreAuthorize("hasAnyAuthority('" + PermissionCodes.PLAN_APPROVE + "')")
    public PlanResponse approve(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        return service.approve(id, CurrentUser.from(jwt).id());
    }

    @PostMapping("/{id}/reject")
    @PreAuthorize("hasAnyAuthority('" + PermissionCodes.PLAN_APPROVE + "')")
    public PlanResponse reject(@PathVariable Long id, @Valid @RequestBody PlanRejectRequest req, @AuthenticationPrincipal Jwt jwt) {
        return service.reject(id, req, CurrentUser.from(jwt).id());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAnyAuthority('" + PermissionCodes.PLAN_CREATE + "')")
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
