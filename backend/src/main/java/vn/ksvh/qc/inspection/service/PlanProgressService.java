package vn.ksvh.qc.inspection.service;

import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import lombok.RequiredArgsConstructor;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.ksvh.qc.inspection.domain.*;
import vn.ksvh.qc.inspection.dto.PlanProgress;
import vn.ksvh.qc.inspection.dto.PlanViewCounts;
import vn.ksvh.qc.shared.util.BusinessDates;

import java.time.Clock;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/** Tiến độ và nhóm việc của kế hoạch, tính từ trạng thái phiếu (không lưu số cộng dồn). */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PlanProgressService {

    /** Phiếu không còn việc phải chấm: đã nộp hoặc đã huỷ. */
    private static final List<InspectionStatus> SETTLED = List.of(
            InspectionStatus.SUBMITTED, InspectionStatus.AWAITING_ACK, InspectionStatus.COMPLETED, InspectionStatus.CANCELLED);

    /** Phiếu không còn lỗi tồn đọng. Phiếu có lỗi giữ SUBMITTED tới khi mọi lỗi xong; AWAITING_ACK là phiếu không lỗi. */
    private static final List<InspectionStatus> FINISHED = List.of(
            InspectionStatus.AWAITING_ACK, InspectionStatus.COMPLETED, InspectionStatus.CANCELLED);

    private final Clock clock;
    private final PlanAssignmentRepository planAssignmentRepository;
    private final InspectionPlanRepository planRepository;

    public Map<Long, PlanProgress> progressOf(Collection<Long> planIds) {
        if (planIds.isEmpty()) {
            return Map.of();
        }
        return planAssignmentRepository.progressByPlanIdIn(planIds, BusinessDates.today(clock)).stream()
                .collect(Collectors.toMap(r -> ((Number) r[0]).longValue(),
                        r -> new PlanProgress(intOf(r[1]), intOf(r[2]), intOf(r[3]), intOf(r[4]), intOf(r[5]), intOf(r[6]))));
    }

    public PlanViewCounts counts() {
        return new PlanViewCounts(count(PlanView.PENDING), count(PlanView.RUNNING), count(PlanView.LATE),
                count(PlanView.DONE), count(PlanView.DRAFT));
    }

    public Specification<InspectionPlan> viewSpec(PlanView view) {
        LocalDate today = BusinessDates.today(clock);
        return (root, q, cb) -> switch (view) {
            case PENDING -> cb.equal(root.get("status"), PlanStatus.PENDING_APPROVAL);
            case DRAFT -> root.get("status").in(PlanStatus.DRAFT, PlanStatus.REJECTED);
            case RUNNING -> cb.and(approved(root, cb), hasAssignmentNotIn(FINISHED, root, q, cb, null));
            case LATE -> cb.and(approved(root, cb), hasAssignmentNotIn(SETTLED, root, q, cb, today));
            case DONE -> cb.and(approved(root, cb), cb.not(hasAssignmentNotIn(FINISHED, root, q, cb, null)));
        };
    }

    private long count(PlanView view) {
        return planRepository.count(viewSpec(view));
    }

    private static Predicate approved(Root<InspectionPlan> root, CriteriaBuilder cb) {
        return cb.equal(root.get("status"), PlanStatus.APPROVED);
    }

    /** Còn nhà hàng chưa có phiếu hoặc phiếu chưa tới các trạng thái đã cho; overdueBefore khác null thì chỉ tính nhà hàng có hạn trước ngày đó. */
    private static Predicate hasAssignmentNotIn(List<InspectionStatus> statuses, Root<InspectionPlan> plan, CriteriaQuery<?> q,
                                                CriteriaBuilder cb, LocalDate overdueBefore) {
        var assignments = q.subquery(Long.class);
        var a = assignments.from(PlanAssignment.class);
        var settled = assignments.subquery(Long.class);
        var i = settled.from(Inspection.class);
        settled.select(i.get("id")).where(cb.equal(i.get("id"), a.get("inspectionId")), i.get("status").in(statuses));

        Predicate where = cb.and(cb.equal(a.get("planId"), plan.get("id")), cb.not(cb.exists(settled)));
        if (overdueBefore != null) {
            where = cb.and(where, cb.lessThan(cb.coalesce(a.<LocalDate>get("deadline"), plan.<LocalDate>get("endDate")), overdueBefore));
        }
        assignments.select(a.get("id")).where(where);
        return cb.exists(assignments);
    }

    private static int intOf(Object value) {
        return ((Number) value).intValue();
    }
}
