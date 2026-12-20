package vn.ksvh.qc.report.service.pdf;

import vn.ksvh.qc.inspection.api.InspectionReport;

import java.math.BigDecimal;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;

/** Chữ hiển thị trong biên bản PDF, giữ giống màn hình (frontend: inspection.types.ts, status.ts, inspection-metrics.ts). */
final class InspectionReportText {

    static final String NONE = "—";
    static final String FAILED = "Không đạt";

    private InspectionReportText() {
    }

    static String status(String status) {
        return switch (status) {
            case "ASSIGNED" -> "Đã phân công";
            case "IN_PROGRESS" -> "Đang đánh giá";
            case "SUBMITTED" -> "Đã nộp";
            case "AWAITING_ACK" -> "Chờ xác nhận biên bản";
            case "COMPLETED" -> "Hoàn thành";
            case "CANCELLED" -> "Đã huỷ";
            default -> status;
        };
    }

    static String kind(InspectionReport r) {
        String kind = switch (r.kind()) {
            case "PERIODIC" -> "Định kỳ";
            case "SURPRISE" -> "Đột xuất";
            case "VERIFICATION" -> "Kiểm tra khắc phục";
            default -> r.kind();
        };
        return kind + ("REMOTE".equals(r.mode()) ? ", từ xa" : ", thực tế tại nhà hàng");
    }

    static String location(InspectionReport r) {
        if (r.locationStatus() == null) {
            return NONE;
        }
        String label = switch (r.locationStatus()) {
            case "VERIFIED" -> "Đúng vị trí";
            case "OUTSIDE_RADIUS" -> "Ngoài bán kính";
            case "UNVERIFIED" -> "Chưa xác minh vị trí";
            case "REMOTE" -> "Kiểm tra từ xa";
            default -> r.locationStatus();
        };
        long meters = r.checkinDistanceM() == null ? 0 : Math.round(r.checkinDistanceM());
        return meters > 0 ? label + ", cách " + meters + " m" : label;
    }

    static String score(BigDecimal score) {
        return score == null ? NONE
                : new DecimalFormat("0.##", DecimalFormatSymbols.getInstance(Locale.forLanguageTag("vi-VN"))).format(score) + "%";
    }

    /** Hạng A từ 95%, B từ 85%, C từ 70%; dưới 70% hoặc có lỗi M4 là Không đạt. */
    static String grade(BigDecimal score, String maxRiskLevel) {
        if (score == null) {
            return "Chưa chấm";
        }
        double value = score.doubleValue();
        if ("M4".equals(maxRiskLevel) || value < 70) {
            return FAILED;
        }
        return value >= 95 ? "Hạng A" : value >= 85 ? "Hạng B" : "Hạng C";
    }

    static String duration(Instant from, Instant to) {
        if (from == null || to == null || to.isBefore(from)) {
            return NONE;
        }
        long minutes = Duration.between(from, to).toMinutes();
        if (minutes < 60) {
            return minutes + " phút";
        }
        return minutes / 60 + " giờ" + (minutes % 60 > 0 ? " " + minutes % 60 + " phút" : "");
    }
}
