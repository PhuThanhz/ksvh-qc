package vn.ksvh.qc.inspection.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.ksvh.qc.criteria.api.CriteriaLookupApi;
import vn.ksvh.qc.criteria.api.CriterionGroupRef;
import vn.ksvh.qc.criteria.api.TemplateRef;
import vn.ksvh.qc.inspection.domain.*;
import vn.ksvh.qc.inspection.dto.MyScheduleItemResponse;
import vn.ksvh.qc.organization.api.OrgUnitLookupApi;
import vn.ksvh.qc.organization.api.OrgUnitRef;
import vn.ksvh.qc.security.CurrentUser;
import vn.ksvh.qc.shared.error.BusinessException;
import vn.ksvh.qc.shared.error.ErrorCode;
import vn.ksvh.qc.shared.util.BusinessDates;
import vn.ksvh.qc.user.api.UserAccountApi;
import vn.ksvh.qc.user.api.UserSummary;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class MyScheduleQueryService {

    private final Clock clock;
    private final PlanAssignmentRepository planAssignmentRepository;
    private final InspectionPlanRepository planRepository;
    private final InspectionRepository inspectionRepository;
    private final InspectionItemRepository inspectionItemRepository;
    private final OrgUnitLookupApi orgUnitLookupApi;
    private final CriteriaLookupApi criteriaLookupApi;
    private final UserAccountApi userAccountApi;

    public List<MyScheduleItemResponse> getMySchedule(LocalDate from, LocalDate to, CurrentUser user) {
        LocalDate today = BusinessDates.today(clock);
        LocalDate start = from != null ? from : today.minusDays(45);
        LocalDate end = to != null ? to : today.plusDays(75);
        if (end.isBefore(start)) {
            throw new BusinessException(ErrorCode.VALIDATION_FAILED, "Ngày kết thúc phải sau hoặc bằng ngày bắt đầu");
        }
        if (start.plusDays(366).isBefore(end)) {
            throw new BusinessException(ErrorCode.VALIDATION_FAILED, "Chỉ xem lịch tối đa 1 năm");
        }

        List<Long> managedRestaurants = orgUnitLookupApi.findRestaurantIdsManagedBy(user.id());

        List<PlanAssignment> assignments = new ArrayList<>(
                planAssignmentRepository.findInspectorScheduleRange(user.id(), start, end));
        if (!managedRestaurants.isEmpty()) {
            Set<Long> seenAssignmentIds = assignments.stream().map(PlanAssignment::getId).collect(Collectors.toSet());
            for (PlanAssignment a : planAssignmentRepository.findRestaurantScheduleRange(managedRestaurants, start, end)) {
                if (seenAssignmentIds.add(a.getId())) {
                    assignments.add(a);
                }
            }
        }

        Instant fromInstant = start.atStartOfDay(BusinessDates.ZONE).toInstant();
        Instant toInstant = end.plusDays(1).atStartOfDay(BusinessDates.ZONE).toInstant().minusMillis(1);
        List<Inspection> directInspections = new ArrayList<>(
                inspectionRepository.findByInspectorInRange(user.id(), fromInstant, toInstant));
        if (!managedRestaurants.isEmpty()) {
            Set<Long> seenIds = directInspections.stream().map(Inspection::getId).collect(Collectors.toSet());
            for (Inspection i : inspectionRepository.findByRestaurantsInRange(managedRestaurants, fromInstant, toInstant)) {
                if (seenIds.add(i.getId())) {
                    directInspections.add(i);
                }
            }
        }

        Set<Long> linkedInspectionIds = assignments.stream()
                .map(PlanAssignment::getInspectionId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        List<Inspection> standaloneInspections = directInspections.stream()
                .filter(i -> !linkedInspectionIds.contains(i.getId()))
                .toList();

        List<Long> allPlanIds = Stream.concat(
                        assignments.stream().map(PlanAssignment::getPlanId),
                        standaloneInspections.stream().map(Inspection::getPlanId))
                .filter(Objects::nonNull).distinct().toList();
        Map<Long, InspectionPlan> plans = planRepository.findAllById(allPlanIds).stream()
                .collect(Collectors.toMap(InspectionPlan::getId, Function.identity()));

        List<Long> allInspectionIds = Stream.concat(
                        linkedInspectionIds.stream(),
                        standaloneInspections.stream().map(Inspection::getId))
                .distinct().toList();
        Map<Long, Inspection> inspectionsById = inspectionRepository.findAllById(allInspectionIds).stream()
                .collect(Collectors.toMap(Inspection::getId, Function.identity()));

        Map<Long, BigDecimal> scoreByInspection = loadComplianceScores(allInspectionIds);

        List<Long> restIds = Stream.concat(
                        assignments.stream().map(PlanAssignment::getRestaurantId),
                        standaloneInspections.stream().map(Inspection::getRestaurantId))
                .distinct().toList();
        List<Long> inspectorIds = Stream.concat(
                        assignments.stream().map(PlanAssignment::getInspectorId),
                        standaloneInspections.stream().map(Inspection::getInspectorId))
                .distinct().toList();
        List<Long> templateIds = Stream.concat(
                        assignments.stream().map(PlanAssignment::getTemplateId),
                        standaloneInspections.stream().map(Inspection::getTemplateId))
                .filter(Objects::nonNull).distinct().toList();
        List<Long> topicIds = Stream.concat(
                        assignments.stream().flatMap(a -> a.getTopicGroupIds().stream()),
                        standaloneInspections.stream().flatMap(i -> i.getTopicGroupIds().stream()))
                .distinct().toList();

        Map<Long, OrgUnitRef> rests = orgUnitLookupApi.findRefs(restIds);
        Map<Long, UserSummary> users = userAccountApi.findSummaries(inspectorIds);
        Map<Long, TemplateRef> templates = criteriaLookupApi.findTemplates(templateIds);
        Map<Long, CriterionGroupRef> groups = criteriaLookupApi.findGroups(topicIds);

        List<MyScheduleItemResponse> result = new ArrayList<>();

        for (PlanAssignment a : assignments) {
            InspectionPlan plan = plans.get(a.getPlanId());
            Inspection insp = a.getInspectionId() != null ? inspectionsById.get(a.getInspectionId()) : null;
            OrgUnitRef r = rests.get(a.getRestaurantId());
            UserSummary u = users.get(a.getInspectorId());
            Long tplId = a.getTemplateId() != null ? a.getTemplateId() : (insp != null ? insp.getTemplateId() : null);
            TemplateRef tpl = tplId != null ? templates.get(tplId) : null;
            List<String> tNames = a.getTopicGroupIds().stream()
                    .map(groups::get).filter(Objects::nonNull).map(CriterionGroupRef::name).toList();

            LocalDate effectiveDate = a.getScheduledDate();
            boolean exact = effectiveDate != null;
            if (effectiveDate == null && insp != null && insp.getCheckinAt() != null) {
                effectiveDate = LocalDate.ofInstant(insp.getCheckinAt(), BusinessDates.ZONE);
                exact = true;
            }
            if (effectiveDate == null && plan != null) {
                effectiveDate = plan.getEndDate();
            }
            if (effectiveDate == null) {
                effectiveDate = today;
            }

            InspectionKind kind = insp != null ? insp.getInspectionType()
                    : (plan != null ? plan.getInspectionKind() : InspectionKind.PERIODIC);

            result.add(new MyScheduleItemResponse(
                    a.getId(),
                    plan != null ? plan.getId() : a.getPlanId(),
                    plan != null ? plan.getPlanCode() : null,
                    plan != null ? plan.getTitle() : null,
                    plan != null ? plan.getStatus() : null,
                    plan != null ? plan.getStartDate() : null,
                    plan != null ? plan.getEndDate() : null,
                    effectiveDate,
                    exact,
                    a.getRestaurantId(),
                    r != null ? r.code() : null,
                    r != null ? r.name() : null,
                    a.getInspectorId(),
                    u != null ? u.fullName() : null,
                    tpl != null ? tpl.name() : null,
                    tNames,
                    kind,
                    insp != null ? insp.getInspectionMode() : InspectionMode.ON_SITE,
                    insp != null ? insp.getId() : null,
                    insp != null ? insp.getCode() : null,
                    insp != null ? insp.getStatus() : null,
                    insp != null ? scoreByInspection.get(insp.getId()) : null
            ));
        }

        for (Inspection i : standaloneInspections) {
            InspectionPlan plan = i.getPlanId() != null ? plans.get(i.getPlanId()) : null;
            OrgUnitRef r = rests.get(i.getRestaurantId());
            UserSummary u = users.get(i.getInspectorId());
            TemplateRef tpl = i.getTemplateId() != null ? templates.get(i.getTemplateId()) : null;
            List<String> tNames = i.getTopicGroupIds().stream()
                    .map(groups::get).filter(Objects::nonNull).map(CriterionGroupRef::name).toList();
            Instant ts = i.getCheckinAt() != null ? i.getCheckinAt()
                    : (i.getSubmittedAt() != null ? i.getSubmittedAt() : i.getCreatedAt());
            LocalDate effectiveDate = ts != null ? LocalDate.ofInstant(ts, BusinessDates.ZONE) : today;

            result.add(new MyScheduleItemResponse(
                    null,
                    plan != null ? plan.getId() : i.getPlanId(),
                    plan != null ? plan.getPlanCode() : null,
                    plan != null ? plan.getTitle() : null,
                    plan != null ? plan.getStatus() : null,
                    plan != null ? plan.getStartDate() : null,
                    plan != null ? plan.getEndDate() : null,
                    effectiveDate,
                    true,
                    i.getRestaurantId(),
                    r != null ? r.code() : null,
                    r != null ? r.name() : null,
                    i.getInspectorId(),
                    u != null ? u.fullName() : null,
                    tpl != null ? tpl.name() : null,
                    tNames,
                    i.getInspectionType(),
                    i.getInspectionMode(),
                    i.getId(),
                    i.getCode(),
                    i.getStatus(),
                    scoreByInspection.get(i.getId())
            ));
        }

        result.sort(Comparator.comparing(MyScheduleItemResponse::date)
                .thenComparing(it -> it.inspectionId() != null ? it.inspectionId() : Long.MAX_VALUE));
        return result;
    }

    private Map<Long, BigDecimal> loadComplianceScores(List<Long> inspectionIds) {
        if (inspectionIds.isEmpty()) return Map.of();
        Map<Long, BigDecimal> map = new HashMap<>();
        for (Object[] row : inspectionItemRepository.summarizeByInspectionIds(inspectionIds)) {
            Long id = ((Number) row[0]).longValue();
            int passWeight = row[5] != null ? ((Number) row[5]).intValue() : 0;
            int failWeight = row[6] != null ? ((Number) row[6]).intValue() : 0;
            if (passWeight + failWeight > 0) {
                BigDecimal score = BigDecimal.valueOf(passWeight * 100.0 / (passWeight + failWeight))
                        .setScale(2, RoundingMode.HALF_UP);
                map.put(id, score);
            }
        }
        return map;
    }
}
