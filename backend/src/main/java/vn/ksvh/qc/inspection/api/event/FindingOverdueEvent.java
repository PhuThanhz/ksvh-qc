package vn.ksvh.qc.inspection.api.event;

import java.time.LocalDate;

public record FindingOverdueEvent(
        Long findingId,
        Long restaurantId,
        String restaurantName,
        String criterionName,
        int newScore,
        LocalDate newDeadline
) {
}
