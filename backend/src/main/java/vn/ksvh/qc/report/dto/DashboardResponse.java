package vn.ksvh.qc.report.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import java.math.BigDecimal;
import java.util.List;

/** Số liệu trang Tổng quan: chỉ số chính và dữ liệu biểu đồ chuẩn PDF KSVH. */
public record DashboardResponse(
        Kpis kpis,
        List<MonthPoint> trend,
        List<CountItem> openByRiskLevel,
        List<CountItem> findingsByStatus,
        List<RestaurantRisk> topRestaurants,
        List<CountItem> topCriteria,
        List<RestaurantCompliance> restaurantCompliance) {

    /**
     * Chỉ số KPI cấp cao hiển thị tại trang tổng quan (Slide 1 PDF).
     */
    public record Kpis(
            @Schema(nullable = true) BigDecimal complianceRate,
            long openFindings,
            long highRiskFindings,
            long inspectionsThisMonth,
            long inspectionsLastMonth,
            long restaurantsInspectedThisMonth,
            @Schema(description = "Lỗi đang mở đã quá hạn ít nhất một lần (job 00:05 đặt hạn mới nên không thể chỉ so hạn với hôm nay)")
            long overdueFindings,
            @Schema(nullable = true) BigDecimal onTimeRate,
            @Schema(description = "Số biên bản nộp trong kỳ đang chọn") long periodInspections,
            @Schema(description = "Số nhà hàng có biên bản nộp trong kỳ") long periodRestaurants,
            @Schema(description = "Số lỗi ghi nhận trong kỳ, không tính lỗi bị bác") long periodFindings,
            @Schema(description = "Số lỗi đóng (nghiệm thu đạt) trong kỳ") long periodClosedFindings) {
    }

    /** month dạng yyyy-MM, hoặc yyyy-MM-dd khi kỳ từ 31 ngày trở xuống (thống kê theo ngày). */
    public record MonthPoint(String month, long inspections, long findings) {
    }

    /** key: mã (mức rủi ro, trạng thái, mã tiêu chí); label: tên hiển thị. */
    public record CountItem(String key, String label, long count) {
    }

    public record RestaurantRisk(Long id, String code, String name, long openFindings, long riskScore) {
    }

    /** Điểm tuân thủ theo từng nhà hàng (Slide 1 PDF: Biểu đồ cột tuân thủ). */
    public record RestaurantCompliance(
            Long id,
            String code,
            String name,
            @Schema(nullable = true) BigDecimal complianceScore,
            boolean attention) {
    }
}
