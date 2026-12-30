package vn.ksvh.qc.inspection.service;

import java.time.Instant;
import java.math.BigDecimal;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import vn.ksvh.qc.criteria.api.CriteriaLookupApi;
import vn.ksvh.qc.criteria.api.CriterionGroupRef;
import vn.ksvh.qc.criteria.api.TemplateRef;
import vn.ksvh.qc.inspection.domain.*;
import vn.ksvh.qc.inspection.dto.InspectionItemResponse;
import vn.ksvh.qc.inspection.dto.InspectionResponse;
import vn.ksvh.qc.organization.api.OrgUnitLookupApi;
import vn.ksvh.qc.organization.api.OrgUnitRef;
import vn.ksvh.qc.security.CurrentUser;
import vn.ksvh.qc.shared.error.NotFoundException;
import vn.ksvh.qc.shared.util.BusinessDates;
import vn.ksvh.qc.shared.web.PageResponse;
import vn.ksvh.qc.shared.web.SortKeys;
import vn.ksvh.qc.user.api.UserAccountApi;
import vn.ksvh.qc.user.api.UserSummary;

import java.time.Clock;
import java.time.LocalDate;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class InspectionQueryService {

    private final InspectionRepository inspectionRepository;
    private final InspectionItemRepository inspectionItemRepository;
    private final FindingRepository findingRepository;
    private final CriteriaLookupApi criteriaLookupApi;
    private final OrgUnitLookupApi orgUnitLookupApi;
    private final UserAccountApi userAccountApi;
    private final InspectionAccess access;
    private final InspectionDueService dueService;
    private final Clock clock;

    /** Điểm tuân thủ sau khiếu nại, giống InspectionResponse: lỗi đã huỷ bỏ tính là Đạt. */
    private static final String SCORE_SQL = """
            (select sum(case when ii.result = 'PASS' or d.id is not null then ii.base_impact else 0 end) * 100.0
                    / nullif(sum(ii.base_impact), 0)
               from inspection_items ii
               left join findings d on d.inspection_item_id = ii.id and d.status = 'DISMISSED'
              where ii.inspection_id = ? and ii.result in ('PASS', 'FAIL'))""";

    private static final SortKeys<Inspection> SORT_KEYS = new SortKeys<Inspection>()
            .fields("createdAt", "submittedAt", "code")
            .rank("inspectionType", InspectionKind.class)
            .rank("status", InspectionStatus.class)
            .sql("restaurantName", String.class, "(select o.name from org_units o where o.id = ?)", "restaurantId")
            .sql("inspectorName", String.class, "(select u.full_name from users u where u.id = ?)", "inspectorId")
            .sql("templateName", String.class, "(select t.name from inspection_templates t where t.id = ?)", "templateId")
            // Ngày hiện ở cột Ngày: đã nộp thì ngày nộp, chưa nộp thì hạn chấm, không có hạn thì ngày tạo
            .sql("date", Instant.class, """
                    coalesce(?, (select coalesce(a.deadline, p.end_date)::timestamptz from inspection_plan_assignments a
                                   join inspection_plans p on p.id = a.plan_id where a.inspection_id = ? limit 1),
                             (select p.end_date::timestamptz from inspection_plans p where p.id = ?), ?)""",
                    "submittedAt", "id", "planId", "createdAt")
            .sql("score", BigDecimal.class, "case when ? is null then null else " + SCORE_SQL + " end", "submittedAt", "id")
            // Hạng: có lỗi M4 là Không đạt nên đứng dưới mọi phiếu khác, còn lại theo điểm
            .sql("grade", BigDecimal.class, "case when ? is null then null else " + SCORE_SQL + """
                     - (case when exists (select 1 from findings f where f.inspection_id = ? and f.status <> 'DISMISSED'
                                             and f.risk_level_code = 'M4') then 1000 else 0 end) end""",
                    "submittedAt", "id", "id");

    public PageResponse<InspectionResponse> search(String keyword, Long restaurantId, Long inspectorId,
                                                  InspectionStatus status, boolean late, LocalDate month,
                                                  Pageable pageable, CurrentUser user) {
        Specification<Inspection> spec = Specification.unrestricted();
        Specification<Inspection> scope = access.inspectionScope(user);
        if (scope != null) {
            spec = spec.and(scope);
        }
        if (StringUtils.hasText(keyword)) {
            List<Long> matched = orgUnitLookupApi.findIdsByKeyword(keyword);
            String kw = "%" + keyword.trim().toLowerCase(Locale.ROOT) + "%";
            spec = spec.and((root, q, cb) -> cb.or(
                    cb.like(cb.lower(root.get("code")), kw),
                    matched.isEmpty() ? cb.disjunction() : root.get("restaurantId").in(matched)
            ));
        }
        if (restaurantId != null) {
            spec = spec.and((root, q, cb) -> cb.equal(root.get("restaurantId"), restaurantId));
        }
        if (inspectorId != null) {
            spec = spec.and((root, q, cb) -> cb.equal(root.get("inspectorId"), inspectorId));
        }
        if (status != null) {
            spec = spec.and((root, q, cb) -> cb.equal(root.get("status"), status));
        }
        if (late) {
            spec = spec.and(dueService.late());
        }
        if (month != null) {
            spec = spec.and(dueService.inMonth(month));
        }

        var page = SORT_KEYS.search(spec, pageable, inspectionRepository::findAll);

        var restaurantIds = page.getContent().stream().map(Inspection::getRestaurantId).distinct().toList();
        var inspectorIds = page.getContent().stream().map(Inspection::getInspectorId).distinct().toList();
        var templateIds = page.getContent().stream().map(Inspection::getTemplateId).distinct().toList();
        var inspectionIds = page.getContent().stream().map(Inspection::getId).toList();
        var allTopicGroupIds = page.getContent().stream()
                .flatMap(ins -> ins.getTopicGroupIds().stream())
                .distinct()
                .toList();

        Map<Long, OrgUnitRef> restaurants = orgUnitLookupApi.findRefs(restaurantIds);
        Map<Long, UserSummary> inspectors = userAccountApi.findSummaries(inspectorIds);
        Map<Long, TemplateRef> templates = criteriaLookupApi.findTemplates(templateIds);
        Map<Long, CriterionGroupRef> topicGroups = criteriaLookupApi.findGroups(allTopicGroupIds);

        Map<Long, Integer> riskScoreMap = new HashMap<>();
        Map<Long, String> maxRiskMap = new HashMap<>();
        Map<Long, int[]> itemSummaryMap = new HashMap<>();
        if (!inspectionIds.isEmpty()) {
            for (Object[] row : findingRepository.findRiskSummariesByInspectionIds(inspectionIds)) {
                Long insId = ((Number) row[0]).longValue();
                int sumScore = ((Number) row[1]).intValue();
                String maxCode = (String) row[2];
                riskScoreMap.put(insId, sumScore);
                maxRiskMap.put(insId, maxCode);
            }
            for (Object[] row : inspectionItemRepository.summarizeByInspectionIds(inspectionIds)) {
                Long insId = ((Number) row[0]).longValue();
                itemSummaryMap.put(insId, new int[]{
                        row[1] != null ? ((Number) row[1]).intValue() : 0,
                        row[2] != null ? ((Number) row[2]).intValue() : 0,
                        row[3] != null ? ((Number) row[3]).intValue() : 0,
                        row[4] != null ? ((Number) row[4]).intValue() : 0,
                        row[5] != null ? ((Number) row[5]).intValue() : 0,
                        row[6] != null ? ((Number) row[6]).intValue() : 0
                });
            }
        }

        Map<Long, Integer> dismissedWeights = inspectionIds.isEmpty() ? Map.of()
                : inspectionItemRepository.sumDismissedWeightByInspectionIds(inspectionIds).stream()
                        .collect(Collectors.toMap(r -> ((Number) r[0]).longValue(), r -> ((Number) r[1]).intValue()));
        Map<Long, LocalDate> dueDates = dueService.dueDates(page.getContent());

        return PageResponse.of(page, i -> {
            String rName = restaurants.containsKey(i.getRestaurantId()) ? restaurants.get(i.getRestaurantId()).name() : null;
            String tName = i.getTemplateId() != null && templates.containsKey(i.getTemplateId()) ? templates.get(i.getTemplateId()).name() : null;
            String insName = inspectors.containsKey(i.getInspectorId()) ? inspectors.get(i.getInspectorId()).fullName() : null;
            int totalRisk = riskScoreMap.getOrDefault(i.getId(), 0);
            String maxRisk = maxRiskMap.get(i.getId());
            List<String> tNames = i.getTopicGroupIds().stream()
                    .map(topicGroups::get)
                    .filter(Objects::nonNull)
                    .map(CriterionGroupRef::name)
                    .toList();
            int[] s = itemSummaryMap.getOrDefault(i.getId(), new int[6]);
            return InspectionResponse.fromSummary(i, rName, tName, insName, totalRisk, maxRisk, tNames,
                    s[0], s[1], s[2], s[3], s[4], s[5], dismissedWeights.getOrDefault(i.getId(), 0))
                    .withDueDate(dueDates.get(i.getId()));
        });
    }

    private static final List<InspectionStatus> OPEN_TASK_STATUSES = List.of(InspectionStatus.ASSIGNED, InspectionStatus.IN_PROGRESS);

    public List<InspectionResponse> listMyInspections(Long inspectorId) {
        return toTaskResponses(inspectionRepository.findByInspectorIdAndStatusIn(inspectorId, OPEN_TASK_STATUSES));
    }

    public List<InspectionResponse> listMySubmissionsToday(Long inspectorId) {
        var today = BusinessDates.today(clock);
        var start = today.atStartOfDay(BusinessDates.ZONE).toInstant();
        var end = today.plusDays(1).atStartOfDay(BusinessDates.ZONE).toInstant();
        var done = List.of(InspectionStatus.SUBMITTED, InspectionStatus.AWAITING_ACK, InspectionStatus.COMPLETED);
        return toTaskResponses(inspectionRepository.findMySubmissions(inspectorId, start, end, done)).stream()
                .sorted(Comparator.comparing(InspectionResponse::submittedAt).reversed())
                .toList();
    }

    /** Phiếu được giao / đang chấm của mọi chuyên viên – chỉ dành cho người có quyền xem tất cả (kiểm ở controller). */
    public List<InspectionResponse> listTeamTasks() {
        return toTaskResponses(inspectionRepository.findByStatusIn(OPEN_TASK_STATUSES));
    }

    private List<InspectionResponse> toTaskResponses(List<Inspection> list) {
        var restaurantIds = list.stream().map(Inspection::getRestaurantId).distinct().toList();
        var templateIds = list.stream().map(Inspection::getTemplateId).distinct().toList();
        var inspectionIds = list.stream().map(Inspection::getId).toList();
        var allTopicGroupIds = list.stream()
                .flatMap(ins -> ins.getTopicGroupIds().stream())
                .distinct()
                .toList();

        Map<Long, OrgUnitRef> restaurants = orgUnitLookupApi.findRefs(restaurantIds);
        Map<Long, TemplateRef> templates = criteriaLookupApi.findTemplates(templateIds);
        Map<Long, UserSummary> inspectors = userAccountApi.findSummaries(
                list.stream().map(Inspection::getInspectorId).filter(Objects::nonNull).distinct().toList());
        Map<Long, CriterionGroupRef> topicGroups = criteriaLookupApi.findGroups(allTopicGroupIds);
        Map<Long, LocalDate> dueDates = dueService.dueDates(list);

        Map<Long, int[]> itemSummaryMap = new HashMap<>();
        if (!inspectionIds.isEmpty()) {
            for (Object[] row : inspectionItemRepository.summarizeByInspectionIds(inspectionIds)) {
                Long insId = ((Number) row[0]).longValue();
                itemSummaryMap.put(insId, new int[]{
                        row[1] != null ? ((Number) row[1]).intValue() : 0,
                        row[2] != null ? ((Number) row[2]).intValue() : 0,
                        row[3] != null ? ((Number) row[3]).intValue() : 0,
                        row[4] != null ? ((Number) row[4]).intValue() : 0,
                        row[5] != null ? ((Number) row[5]).intValue() : 0,
                        row[6] != null ? ((Number) row[6]).intValue() : 0
                });
            }
        }

        return list.stream().map(i -> {
            String rName = restaurants.containsKey(i.getRestaurantId()) ? restaurants.get(i.getRestaurantId()).name() : null;
            String tName = i.getTemplateId() != null && templates.containsKey(i.getTemplateId()) ? templates.get(i.getTemplateId()).name() : null;
            List<String> tNames = i.getTopicGroupIds().stream()
                    .map(topicGroups::get)
                    .filter(Objects::nonNull)
                    .map(CriterionGroupRef::name)
                    .toList();
            int[] s = itemSummaryMap.getOrDefault(i.getId(), new int[6]);
            UserSummary ins = inspectors.get(i.getInspectorId());
            String insName = ins != null ? ins.fullName() : null;
            return InspectionResponse.fromSummary(i, rName, tName, insName, 0, null, tNames,
                    s[0], s[1], s[2], s[3], s[4], s[5], 0).withDueDate(dueDates.get(i.getId()));
        }).sorted(MY_TASK_ORDER).toList();
    }

    /** Đang chấm trước, rồi hạn gần nhất, phiếu không có hạn xếp cuối, cùng hạn thì phiếu tạo trước lên trước. */
    private static final Comparator<InspectionResponse> MY_TASK_ORDER = Comparator
            .comparing((InspectionResponse r) -> r.status() != InspectionStatus.IN_PROGRESS)
            .thenComparing(InspectionResponse::dueDate, Comparator.nullsLast(Comparator.naturalOrder()))
            .thenComparing(InspectionResponse::createdAt, Comparator.nullsLast(Comparator.naturalOrder()));

    public InspectionResponse get(Long id, CurrentUser user) {
        Inspection i = load(id);
        access.requireRead(i, user);
        return toResponse(i).withDueDate(dueService.dueDates(List.of(i)).get(id));
    }

    public InspectionResponse toResponse(Inspection i) {
        Long id = i.getId();
        var rest = orgUnitLookupApi.findRefs(List.of(i.getRestaurantId())).get(i.getRestaurantId());
        var ins = userAccountApi.findSummaries(List.of(i.getInspectorId())).get(i.getInspectorId());
        var tpl = i.getTemplateId() == null ? null : criteriaLookupApi.findTemplate(i.getTemplateId()).orElse(null);
        Map<Long, CriterionGroupRef> topicGroups = criteriaLookupApi.findGroups(i.getTopicGroupIds());
        List<String> topicNames = i.getTopicGroupIds().stream().map(topicGroups::get).filter(Objects::nonNull).map(CriterionGroupRef::name).toList();

        List<Finding> allFindings = findingRepository.findByInspectionId(id);
        Set<Long> dismissedItemIds = allFindings.stream()
                .filter(f -> f.getStatus() == FindingStatus.DISMISSED)
                .map(Finding::getInspectionItemId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        List<Finding> findings = allFindings.stream()
                .filter(f -> f.getStatus() != FindingStatus.DISMISSED)
                .toList();
        int totalRisk = findings.stream().mapToInt(Finding::getCalculatedScore).sum();
        String maxRisk = findings.stream()
                .map(Finding::getRiskLevelCode)
                .max(Comparator.naturalOrder())
                .orElse(null);

        InspectionResponse res = InspectionResponse.from(i,
                rest != null ? rest.name() : null,
                tpl != null ? tpl.name() : null,
                ins != null ? ins.fullName() : null,
                totalRisk,
                maxRisk,
                topicNames,
                true,
                dismissedItemIds
        );
        return rest != null
                ? res.withRestaurantLocation(rest.latitude(), rest.longitude(), rest.checkinRadiusM())
                : res;
    }

    public List<InspectionItemResponse> listItems(Long id, CurrentUser user) {
        Inspection inspection = load(id);
        access.requireRead(inspection, user);
        List<Finding> findings = findingRepository.findByInspectionId(id);
        Map<Long, Finding> byItemId = findings.stream()
                .filter(f -> f.getInspectionItemId() != null)
                .collect(Collectors.toMap(Finding::getInspectionItemId, Function.identity(), (a, b) -> a));

        List<Long> explicitFindingIds = inspection.getItems().stream()
                .map(InspectionItem::getFindingId)
                .filter(Objects::nonNull)
                .toList();
        Map<Long, Finding> byFindingId = explicitFindingIds.isEmpty() ? Map.of()
                : findingRepository.findAllById(explicitFindingIds).stream()
                .collect(Collectors.toMap(Finding::getId, Function.identity()));

        return inspection.getItems().stream()
                .map(item -> {
                    Finding f = item.getFindingId() != null ? byFindingId.get(item.getFindingId()) : byItemId.get(item.getId());
                    return InspectionItemResponse.from(item, f);
                })
                .toList();
    }

    public Inspection load(Long id) {
        return inspectionRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy phiếu chấm #" + id));
    }

    public Map<Long, UserSummary> lookupInspectors(Collection<Long> ids) {
        return userAccountApi.findSummaries(ids);
    }
}
