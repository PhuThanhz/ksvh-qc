package vn.ksvh.qc.inspection.api.event;

import java.time.LocalDate;
import java.util.List;

public record InspectionAssignmentDigestEvent(LocalDate date, List<Assignment> today, List<Assignment> overdue) {
    public record Assignment(Long restaurantId, String restaurantName, String inspectorName) {}
}
