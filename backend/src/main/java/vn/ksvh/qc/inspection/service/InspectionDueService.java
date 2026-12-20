package vn.ksvh.qc.inspection.service;

import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import lombok.RequiredArgsConstructor;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.ksvh.qc.inspection.domain.*;
import vn.ksvh.qc.inspection.dto.InspectionCounts;
import vn.ksvh.qc.security.CurrentUser;
import vn.ksvh.qc.shared.util.BusinessDates;

import java.time.Clock;
import java.time.LocalDate;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Hạn chấm của phiếu: hạn riêng của dòng phân công, không có thì hạn hoàn thành của kế hoạch.
 * Phiếu không thuộc kế hoạch không có hạn. Dùng chung cho hiển thị, lọc trễ hạn và đếm.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class InspectionDueService {

    private final InspectionRepository inspectionRepository;
    private final PlanAssignmentRepository planAssignmentRepository;
    private final InspectionPlanRepository inspectionPlanRepository;
    private final InspectionAccess access;
    private final Clock clock;

    public Map<Long, LocalDate> dueDates(List<Inspection> list) {
        Map<Long, LocalDate> result = new HashMap<>();
        if (list.isEmpty()) return result;
        Map<Long, LocalDate> assignmentDeadlines = new HashMap<>();
        for (PlanAssignment a : planAssignmentRepository.findByInspectionIdIn(list.stream().map(Inspection::getId).toList())) {
            if (a.getDeadline() != null) assignmentDeadlines.put(a.getInspectionId(), a.getDeadline());
        }
        var planIds = list.stream().map(Inspection::getPlanId).filter(Objects::nonNull).distinct().toList();
        Map<Long, LocalDate> planEnds = planIds.isEmpty() ? Map.of()
                : inspectionPlanRepository.findAllById(planIds).stream()
                        .filter(p -> p.getEndDate() != null)
                        .collect(Collectors.toMap(InspectionPlan::getId, InspectionPlan::getEndDate));
        for (Inspection i : list) {
            LocalDate due = assignmentDeadlines.get(i.getId());
            if (due == null && i.getPlanId() != null) due = planEnds.get(i.getPlanId());
            if (due != null) result.put(i.getId(), due);
        }
        return result;
    }

    /** Phiếu chưa nộp và đã qua hạn (đến hạn hôm nay chưa tính là trễ). */
    public Specification<Inspection> late() {
        LocalDate today = BusinessDates.today(clock);
        return (root, q, cb) -> cb.and(
                root.get("status").in(InspectionStatus.ASSIGNED, InspectionStatus.IN_PROGRESS),
                due(root, q, cb, d -> cb.lessThan(d, today)));
    }

    /** Phiếu của một tháng: đã nộp tính theo ngày nộp; chưa nộp tính theo hạn chấm, không có hạn thì theo ngày tạo. */
    public Specification<Inspection> inMonth(LocalDate anyDay) {
        LocalDate first = anyDay.withDayOfMonth(1);
        LocalDate next = first.plusMonths(1);
        var from = first.atStartOfDay(BusinessDates.ZONE).toInstant();
        var to = next.atStartOfDay(BusinessDates.ZONE).toInstant();
        return (root, q, cb) -> {
            Predicate submitted = cb.and(cb.greaterThanOrEqualTo(root.get("submittedAt"), from), cb.lessThan(root.get("submittedAt"), to));
            Predicate dueInMonth = due(root, q, cb, d -> cb.and(cb.greaterThanOrEqualTo(d, first), cb.lessThan(d, next)));
            Predicate createdInMonth = cb.and(cb.not(due(root, q, cb, cb::isNotNull)),
                    cb.greaterThanOrEqualTo(root.get("createdAt"), from), cb.lessThan(root.get("createdAt"), to));
            return cb.or(submitted, cb.and(cb.isNull(root.get("submittedAt")), cb.or(dueInMonth, createdInMonth)));
        };
    }

    public InspectionCounts counts(CurrentUser user) {
        Specification<Inspection> scope = access.inspectionScope(user);
        Specification<Inspection> visible = scope == null ? Specification.unrestricted() : scope;
        return new InspectionCounts(
                inspectionRepository.count(visible.and(late())),
                count(visible, InspectionStatus.ASSIGNED),
                count(visible, InspectionStatus.IN_PROGRESS),
                count(visible, InspectionStatus.SUBMITTED),
                count(visible, InspectionStatus.AWAITING_ACK));
    }

    private long count(Specification<Inspection> visible, InspectionStatus status) {
        return inspectionRepository.count(visible.and((root, q, cb) -> cb.equal(root.get("status"), status)));
    }

    private static Predicate due(Root<Inspection> i, CriteriaQuery<?> q, CriteriaBuilder cb, Function<Expression<LocalDate>, Predicate> test) {
        var own = q.subquery(Long.class);
        var a = own.from(PlanAssignment.class);
        own.select(a.get("id")).where(cb.equal(a.get("inspectionId"), i.get("id")), cb.isNotNull(a.get("deadline")), test.apply(a.get("deadline")));

        var anyOwn = q.subquery(Long.class);
        var b = anyOwn.from(PlanAssignment.class);
        anyOwn.select(b.get("id")).where(cb.equal(b.get("inspectionId"), i.get("id")), cb.isNotNull(b.get("deadline")));

        var plan = q.subquery(Long.class);
        var p = plan.from(InspectionPlan.class);
        plan.select(p.get("id")).where(cb.equal(p.get("id"), i.get("planId")), test.apply(p.get("endDate")));
        return cb.or(cb.exists(own), cb.and(cb.not(cb.exists(anyOwn)), cb.exists(plan)));
    }
}
