package vn.ksvh.qc.notification.telegram;

import lombok.RequiredArgsConstructor;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import vn.ksvh.qc.inspection.api.event.AppealMeetingRequiredEvent;
import vn.ksvh.qc.inspection.api.event.FindingAppealedEvent;
import vn.ksvh.qc.inspection.api.event.FindingM4AlertEvent;
import vn.ksvh.qc.inspection.api.event.InspectionAssignmentDigestEvent;
import vn.ksvh.qc.inspection.api.event.PlanSubmittedEvent;
import vn.ksvh.qc.inspection.api.event.RemediationDigestEvent;

import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;

import static vn.ksvh.qc.notification.telegram.TelegramGroupPurpose.*;

@Component
@RequiredArgsConstructor
class TelegramGroupEventListener {

    private static final DateTimeFormatter DAY_MONTH = DateTimeFormatter.ofPattern("dd/MM");
    private static final int MAX_ROWS = 15;
    private static final String QC_FINDINGS = "/qc?tab=findings";

    private final TelegramGroupNotifier notifier;

    @EventListener
    void onPlanSubmitted(PlanSubmittedEvent event) {
        notifier.notify(APPROVAL, "Kế hoạch chờ duyệt",
                event.planCode() + " · " + event.title() + "\nNgười gửi: " + event.createdByName(), "/admin/plans?plan=" + event.planId());
    }

    @EventListener
    void onFindingAppealed(FindingAppealedEvent event) {
        notifier.notify(APPROVAL, "Khiếu nại mới",
                event.restaurantName() + " · " + event.criterionName(),
                "/admin/findings?status=APPEALED&finding=" + event.findingId());
    }

    @EventListener
    void onMeetingRequired(AppealMeetingRequiredEvent event) {
        notifier.notify(APPROVAL, "Khiếu nại cần họp", event.restaurantName() + " · " + event.criterionName()
                + "\nÝ kiến thẩm định khác nhau, chờ Quản lý KSVH kết luận.",
                "/admin/findings?status=APPEAL_MEETING&finding=" + event.findingId());
    }

    @EventListener
    void onM4Alert(FindingM4AlertEvent event) {
        notifier.notify(REMEDIATION, "Cảnh báo lỗi M4",
                event.restaurantName() + " · " + event.criterionName() + "\n"
                        + event.calculatedScore() + " điểm. Hạn khắc phục: 1 ngày.",
                QC_FINDINGS + "&finding=" + event.findingId());
    }

    @EventListener
    void onAssignments(InspectionAssignmentDigestEvent event) {
        if (event.today().isEmpty() && event.overdue().isEmpty()) return;
        var lines = new ArrayList<String>();
        lines.add(event.today().size() + " phiếu cần kiểm tra, " + event.overdue().size() + " phiếu trễ hạn");
        addAssignments(lines, "Hôm nay", event.today());
        addAssignments(lines, "Trễ hạn", event.overdue());
        // Trang chủ theo quyền: Trưởng nhóm vào /admin, Chuyên viên vào /qc (lịch /qc chỉ có phiếu của chính người xem).
        notifier.notify(ASSIGNMENT, "Phân công kiểm tra hôm nay · " + DAY_MONTH.format(event.date()),
                String.join("\n", lines), "/");
    }

    @EventListener
    void onRemediation(RemediationDigestEvent event) {
        if (event.restaurants().isEmpty()) return;
        var rows = event.restaurants().stream()
                .map(row -> compact(row.restaurantName(), 90) + ": " + findingCounts(row.overdue(), row.dueTomorrow()))
                .toList();
        long overdue = event.restaurants().stream().mapToLong(RemediationDigestEvent.Restaurant::overdue).sum();
        long due = event.restaurants().stream().mapToLong(RemediationDigestEvent.Restaurant::dueTomorrow).sum();
        var lines = new ArrayList<String>();
        lines.add(rows.size() + " nhà hàng, " + findingCounts(overdue, due));
        addRows(lines, rows);
        notifier.notify(REMEDIATION, "Theo dõi khắc phục lỗi · " + DAY_MONTH.format(event.date()),
                String.join("\n", lines), QC_FINDINGS);
    }

    private static void addAssignments(List<String> lines, String label,
                                       List<InspectionAssignmentDigestEvent.Assignment> assignments) {
        if (assignments.isEmpty()) return;
        var names = new LinkedHashMap<Long, String>();
        var inspectors = new LinkedHashMap<Long, LinkedHashSet<String>>();
        for (var assignment : assignments) {
            names.putIfAbsent(assignment.restaurantId(), assignment.restaurantName());
            inspectors.computeIfAbsent(assignment.restaurantId(), id -> new LinkedHashSet<>()).add(assignment.inspectorName());
        }
        lines.add("\n" + label);
        addRows(lines, names.entrySet().stream()
                .map(row -> compact(String.join(", ", inspectors.get(row.getKey())), 48) + ": " + compact(row.getValue(), 64))
                .toList());
    }

    private static void addRows(List<String> lines, List<String> rows) {
        rows.stream().limit(MAX_ROWS).map(row -> "• " + row).forEach(lines::add);
        if (rows.size() > MAX_ROWS) {
            lines.add("và " + (rows.size() - MAX_ROWS) + " nhà hàng khác");
        }
    }

    private static String findingCounts(long overdue, long due) {
        var parts = new ArrayList<String>(2);
        if (overdue > 0) parts.add(overdue + " lỗi quá hạn");
        if (due > 0) parts.add(due + " lỗi đến hạn ngày mai");
        return String.join(", ", parts);
    }

    private static String compact(String name, int maxLength) {
        String text = name.strip().replaceAll("\\s+", " ");
        if (text.length() <= maxLength) return text;
        int end = maxLength - 1;
        if (Character.isHighSurrogate(text.charAt(end - 1))) end--;
        return text.substring(0, end) + "…";
    }
}
