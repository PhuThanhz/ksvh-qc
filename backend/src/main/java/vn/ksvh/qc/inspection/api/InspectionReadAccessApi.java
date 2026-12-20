package vn.ksvh.qc.inspection.api;

import vn.ksvh.qc.security.CurrentUser;

/** Cho module khác kiểm tra người dùng có được xem phiếu / lỗi này không, cùng quy tắc với màn chi tiết. */
public interface InspectionReadAccessApi {

    /** @throws RuntimeException ACCESS_DENIED hoặc NOT_FOUND khi không được xem */
    void requireInspectionReadable(Long inspectionId, CurrentUser user);

    /** @throws RuntimeException ACCESS_DENIED hoặc NOT_FOUND khi không được xem */
    void requireFindingReadable(Long findingId, CurrentUser user);
}
