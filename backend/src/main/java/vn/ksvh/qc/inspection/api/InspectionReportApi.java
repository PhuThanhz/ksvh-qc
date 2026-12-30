package vn.ksvh.qc.inspection.api;

/** Cho module báo cáo lấy nội dung biên bản. Nơi gọi tự kiểm tra quyền xem qua {@link InspectionReadAccessApi}. */
public interface InspectionReportApi {

    /** @throws RuntimeException NOT_FOUND khi không có phiếu */
    InspectionReport getReport(Long inspectionId);
}
