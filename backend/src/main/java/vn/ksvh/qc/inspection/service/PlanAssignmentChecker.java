package vn.ksvh.qc.inspection.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import vn.ksvh.qc.criteria.api.CriteriaLookupApi;
import vn.ksvh.qc.criteria.api.CriterionGroupRef;
import vn.ksvh.qc.criteria.api.CriterionRef;
import vn.ksvh.qc.criteria.api.TemplateRef;
import vn.ksvh.qc.inspection.domain.InspectionKind;
import vn.ksvh.qc.inspection.domain.PlanAssignment;
import vn.ksvh.qc.organization.api.OrgUnitLookupApi;
import vn.ksvh.qc.organization.api.OrgUnitRef;
import vn.ksvh.qc.shared.error.BusinessException;
import vn.ksvh.qc.shared.error.ErrorCode;

import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Tìm các dòng phân công không tạo được phiếu (mẫu của công ty khác, mẫu đã ngưng, nhà hàng đã đóng…).
 * Mẫu hoặc nhà hàng có thể đổi sau khi lập kế hoạch, nên kiểm tra lại khi gửi duyệt, khi người duyệt mở xem và khi duyệt.
 */
@Component
@RequiredArgsConstructor
public class PlanAssignmentChecker {

    private final OrgUnitLookupApi orgUnitLookupApi;
    private final CriteriaLookupApi criteriaLookupApi;

    /** id dòng phân công → lý do, theo thứ tự trong kế hoạch; dòng hợp lệ không có mặt. */
    public Map<Long, String> issues(InspectionKind kind, List<PlanAssignment> assignments) {
        Map<Long, OrgUnitRef> restaurants = orgUnitLookupApi.findRefs(
                assignments.stream().map(PlanAssignment::getRestaurantId).distinct().toList());
        // findTemplates không kèm tiêu chí, nên đọc từng mẫu (một kế hoạch chỉ dùng vài mẫu)
        Map<Long, TemplateRef> templates = assignments.stream().map(PlanAssignment::getTemplateId)
                .filter(Objects::nonNull).distinct()
                .map(criteriaLookupApi::findTemplate).flatMap(Optional::stream)
                .collect(Collectors.toMap(TemplateRef::id, Function.identity()));
        Map<Long, CriterionGroupRef> groups = criteriaLookupApi.findGroups(
                assignments.stream().map(PlanAssignment::getTopicGroupIds).flatMap(Collection::stream).distinct().toList());
        Map<Long, CriterionRef> criteria = criteriaLookupApi.findCriteria(
                assignments.stream().map(PlanAssignment::getCriterionIds).flatMap(Collection::stream).distinct().toList());

        Map<Long, String> issues = new LinkedHashMap<>();
        for (PlanAssignment a : assignments) {
            String issue = issueOf(kind, a, restaurants.get(a.getRestaurantId()), templates, groups, criteria);
            if (issue != null) {
                issues.put(a.getId(), issue);
            }
        }
        return issues;
    }

    /** Chặn gửi duyệt / duyệt khi còn dòng lỗi, liệt kê hết các nhà hàng để sửa một lần. */
    public void requireValid(InspectionKind kind, List<PlanAssignment> assignments) {
        Map<Long, String> issues = issues(kind, assignments);
        if (issues.isEmpty()) {
            return;
        }
        Map<Long, OrgUnitRef> restaurants = orgUnitLookupApi.findRefs(
                assignments.stream().map(PlanAssignment::getRestaurantId).distinct().toList());
        String detail = assignments.stream().filter(a -> issues.containsKey(a.getId())).map(a -> {
            OrgUnitRef r = restaurants.get(a.getRestaurantId());
            return "%s (%s)".formatted(r != null ? r.name() : "#" + a.getRestaurantId(), issues.get(a.getId()));
        }).collect(Collectors.joining("; "));
        throw new BusinessException(ErrorCode.VALIDATION_FAILED,
                "%d nhà hàng chưa tạo được phiếu: %s".formatted(issues.size(), detail));
    }

    private String issueOf(InspectionKind kind, PlanAssignment a, OrgUnitRef restaurant, Map<Long, TemplateRef> templates,
                           Map<Long, CriterionGroupRef> groups, Map<Long, CriterionRef> criteria) {
        if (restaurant == null || !"RESTAURANT".equals(restaurant.unitType()) || !restaurant.active()) {
            return "Nhà hàng đã ngừng hoạt động";
        }
        if (a.getTemplateId() != null) {
            TemplateRef template = templates.get(a.getTemplateId());
            if (template == null || !template.active()) {
                return "Mẫu phiếu đã ngưng hoạt động";
            }
            if (template.companyId() != null && !template.companyId().equals(restaurant.companyId())) {
                return "Mẫu phiếu của công ty khác";
            }
            if (template.items().isEmpty()) {
                return "Mẫu phiếu không còn tiêu chí nào";
            }
        } else if (kind != InspectionKind.SURPRISE) {
            return "Chưa chọn mẫu phiếu";
        }
        if (!a.getCriterionIds().isEmpty()) {
            boolean anyActive = a.getCriterionIds().stream().map(criteria::get).anyMatch(c -> c != null && c.active());
            return kind != InspectionKind.SURPRISE || anyActive ? null : "Các tiêu chí đã chọn đều ngưng hoạt động";
        }
        return a.getTemplateId() != null ? null : topicIssue(a, restaurant, groups);
    }

    private String topicIssue(PlanAssignment a, OrgUnitRef restaurant, Map<Long, CriterionGroupRef> groups) {
        if (a.getTopicGroupIds().isEmpty()) {
            return "Chưa chọn mẫu phiếu hoặc chuyên đề";
        }
        for (Long id : a.getTopicGroupIds()) {
            CriterionGroupRef group = groups.get(id);
            if (group == null || !group.active()) {
                return "Chuyên đề đã ngưng hoạt động";
            }
            if (group.companyId() != null && !group.companyId().equals(restaurant.companyId())) {
                return "Chuyên đề của công ty khác";
            }
        }
        return criteriaLookupApi.findActiveCriteriaInGroups(a.getTopicGroupIds()).isEmpty()
                ? "Chuyên đề chưa có tiêu chí nào" : null;
    }
}
