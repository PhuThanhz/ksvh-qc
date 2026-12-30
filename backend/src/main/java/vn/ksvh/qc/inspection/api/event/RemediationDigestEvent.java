package vn.ksvh.qc.inspection.api.event;

import java.time.LocalDate;
import java.util.List;

public record RemediationDigestEvent(LocalDate date, List<Restaurant> restaurants) {
    public record Restaurant(String restaurantName, long overdue, long dueTomorrow) {}
}
