package vn.ksvh.qc.report;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import vn.ksvh.qc.security.permission.PermissionCodes;
import vn.ksvh.qc.security.permission.RoleCodes;
import vn.ksvh.qc.support.ApiTestSupport;

import java.nio.charset.StandardCharsets;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class ReportApiTests extends ApiTestSupport {

    private long inspectorId;
    private long companyId;
    private long storeId;
    private long groupId;
    private long crit1Id;
    private long crit2Id;
    private long templateId;
    private long inspectionId;
    private long m4FindingId;

    private static final String[] REPORT_PERMS = {
            PermissionCodes.REPORT_READ,
            PermissionCodes.REPORT_EXPORT,
            PermissionCodes.INSPECTION_READ_ALL,
            PermissionCodes.FINDING_RESPOND
    };

    @BeforeEach
    void setupTestData() {
        inspectorId = insertUser("insp_" + suffix, RoleCodes.KSVH_INSPECTOR);
        companyId = jdbc.queryForObject("INSERT INTO companies(code, name) VALUES (?, 'C') RETURNING id",
                Long.class, "RC-" + suffix);
        storeId = jdbc.queryForObject("""
                INSERT INTO org_units(company_id, code, name, unit_type, latitude, longitude, checkin_radius_m)
                VALUES (?, ?, 'NH Report', 'RESTAURANT', 10.7, 106.6, 150) RETURNING id""",
                Long.class, companyId, "RNH-" + suffix);
        groupId = jdbc.queryForObject("INSERT INTO criterion_groups(code, name) VALUES (?, 'G') RETURNING id",
                Long.class, "RG-" + suffix);
        crit1Id = jdbc.queryForObject("""
                INSERT INTO criteria(group_id, code, name, base_impact)
                VALUES (?, ?, 'Vệ sinh sàn', 2) RETURNING id""",
                Long.class, groupId, "CR1-" + suffix);
        crit2Id = jdbc.queryForObject("""
                INSERT INTO criteria(group_id, code, name, base_impact)
                VALUES (?, ?, 'Hạn sử dụng thực phẩm', 5) RETURNING id""",
                Long.class, groupId, "CR2-" + suffix);
        templateId = jdbc.queryForObject("INSERT INTO inspection_templates(code, name) VALUES (?, 'T') RETURNING id",
                Long.class, "RT-" + suffix);

        inspectionId = jdbc.queryForObject("""
                INSERT INTO inspections(code, restaurant_id, template_id, inspector_id, inspection_type, status,
                                        checkin_lat, checkin_lng, checkin_distance_m, checkin_at, submitted_at, completed_at)
                VALUES (?, ?, ?, ?, 'PERIODIC', 'COMPLETED', 10.7, 106.6, 15.0, now(), now(), now()) RETURNING id""",
                Long.class, "RI-" + suffix, storeId, templateId, inspectorId);

        long item1 = jdbc.queryForObject("""
                INSERT INTO inspection_items(inspection_id, criterion_id, criterion_code, criterion_name, group_name, base_impact, result, sort_order)
                VALUES (?, ?, 'CR1', 'Vệ sinh sàn', 'Vệ sinh', 2, 'PASS', 1) RETURNING id""",
                Long.class, inspectionId, crit1Id);

        long item2 = jdbc.queryForObject("""
                INSERT INTO inspection_items(inspection_id, criterion_id, criterion_code, criterion_name, group_name, base_impact, result, sort_order)
                VALUES (?, ?, 'CR2', 'Hạn sử dụng thực phẩm', 'An toàn', 5, 'FAIL', 2) RETURNING id""",
                Long.class, inspectionId, crit2Id);

        m4FindingId = jdbc.queryForObject("""
                INSERT INTO findings(inspection_id, inspection_item_id, restaurant_id, criterion_id, base_impact, effective_impact,
                                     violation_count, calculated_score, risk_level_code, risk_level_name, deadline_date, status, description)
                VALUES (?, ?, ?, ?, 5, 5, 1, 20, 'M4', 'Đặc biệt nghiêm trọng', current_date + 1, 'OPEN', 'Thịt quá hạn sử dụng 3 ngày') RETURNING id""",
                Long.class, inspectionId, item2, storeId, crit2Id);
    }

    @Test
    void testMonthlySummaryAndExcelExport() throws Exception {
        mvc.perform(get("/api/v1/reports/monthly-summary").with(as(1L, REPORT_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items").isArray())
                .andExpect(jsonPath("$.summary").isMap())
                .andExpect(jsonPath("$.summary.totalInspections").isNumber());

        byte[] excel = mvc.perform(get("/api/v1/reports/monthly-summary/export-excel").with(as(1L, REPORT_PERMS)))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .andReturn().getResponse().getContentAsByteArray();
        assertThat(excel).isNotEmpty();
    }

    @Test
    void testRestaurantRankingsAndExcelExport() throws Exception {
        mvc.perform(get("/api/v1/reports/restaurant-rankings").with(as(1L, REPORT_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items").isArray())
                .andExpect(jsonPath("$.items[?(@.restaurantId == " + storeId + ")].restaurantCode").value("RNH-" + suffix))
                .andExpect(jsonPath("$.items[?(@.restaurantId == " + storeId + ")].m4Count").value(1));

        byte[] excel = mvc.perform(get("/api/v1/reports/restaurant-rankings/export-excel").with(as(1L, REPORT_PERMS)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsByteArray();
        assertThat(excel).isNotEmpty();
    }

    @Test
    void testCriteriaViolationsAndExcelExport() throws Exception {
        mvc.perform(get("/api/v1/reports/criteria-violations").with(as(1L, REPORT_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items").isArray())
                .andExpect(jsonPath("$.totalViolations").isNumber());

        byte[] excel = mvc.perform(get("/api/v1/reports/criteria-violations/export-excel").with(as(1L, REPORT_PERMS)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsByteArray();
        assertThat(excel).isNotEmpty();
    }

    @Test
    void testRemediationStatusAndExcelExport() throws Exception {
        mvc.perform(get("/api/v1/reports/remediations").with(as(1L, REPORT_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items").isArray())
                .andExpect(jsonPath("$.summary").isMap());

        byte[] excel = mvc.perform(get("/api/v1/reports/remediations/export-excel").with(as(1L, REPORT_PERMS)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsByteArray();
        assertThat(excel).isNotEmpty();
    }

    @Test
    void testInspectorProductivityAndExcelExport() throws Exception {
        mvc.perform(get("/api/v1/reports/inspector-productivity").with(as(1L, REPORT_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items").isArray());

        byte[] excel = mvc.perform(get("/api/v1/reports/inspector-productivity/export-excel").with(as(1L, REPORT_PERMS)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsByteArray();
        assertThat(excel).isNotEmpty();
    }

    /** Phiếu có 2 lỗi (1 bị bỏ sau khiếu nại) + 1 tiêu chí Đạt: không được đếm lặp và không đếm lỗi đã bỏ. */
    @Test
    void reportsIgnoreDismissedFindingsAndDoNotMultiplyRows() throws Exception {
        long item3 = jdbc.queryForObject("""
                INSERT INTO inspection_items(inspection_id, criterion_id, criterion_code, criterion_name, group_name, base_impact, result, sort_order)
                VALUES (?, ?, 'CR3', 'Bàn ghế', 'Vệ sinh', 3, 'FAIL', 3) RETURNING id""", Long.class, inspectionId, crit1Id);
        jdbc.update("""
                INSERT INTO findings(inspection_id, inspection_item_id, restaurant_id, criterion_id, base_impact, effective_impact,
                                     violation_count, calculated_score, risk_level_code, risk_level_name, deadline_date, status, description)
                VALUES (?, ?, ?, ?, 3, 3, 1, 4, 'M2', 'Trung bình', current_date + 30, 'DISMISSED', 'Lỗi đã bỏ')""",
                inspectionId, item3, storeId, crit1Id);
        jdbc.update("UPDATE findings SET status = 'CLOSED', verified_at = now() WHERE id = ?", m4FindingId);
        jdbc.update("UPDATE inspections SET checkin_at = submitted_at - interval '40 minutes' WHERE id = ?", inspectionId);
        // Phiếu thứ hai không có lỗi, chấm 20 phút: trung bình đúng là 30 phút.
        jdbc.update("""
                INSERT INTO inspections(code, restaurant_id, template_id, inspector_id, inspection_type, status,
                                        checkin_at, submitted_at, completed_at)
                VALUES (?, ?, ?, ?, 'PERIODIC', 'COMPLETED', now() - interval '20 minutes', now(), now())""",
                "RI2-" + suffix, storeId, templateId, inspectorId);

        String store = String.valueOf(storeId);
        // Đạt 2 + lỗi đã bỏ 3 trên tổng 10 = 50%
        mvc.perform(get("/api/v1/reports/monthly-summary").param("restaurantId", store).with(as(1L, REPORT_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.summary.totalInspections").value(2))
                .andExpect(jsonPath("$.summary.complianceRate").value(50.0))
                .andExpect(jsonPath("$.summary.totalFindings").value(1))
                .andExpect(jsonPath("$.summary.m2Count").value(0))
                .andExpect(jsonPath("$.summary.m4Count").value(1));
        mvc.perform(get("/api/v1/reports/restaurant-rankings").param("restaurantId", store).with(as(1L, REPORT_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].inspectionCount").value(2))
                .andExpect(jsonPath("$.items[0].complianceRate").value(50.0))
                .andExpect(jsonPath("$.items[0].averageScore").value(20.0));
        mvc.perform(get("/api/v1/reports/remediations").param("restaurantId", store).with(as(1L, REPORT_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.summary.totalFindings").value(1))
                .andExpect(jsonPath("$.summary.onTimeRate").value(100.0));
        mvc.perform(get("/api/v1/reports/criteria-violations").param("companyId", String.valueOf(companyId)).with(as(1L, REPORT_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalViolations").value(1));
        mvc.perform(get("/api/v1/reports/inspector-productivity").param("inspectorId", String.valueOf(inspectorId)).with(as(1L, REPORT_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].totalAssigned").value(2))
                .andExpect(jsonPath("$.items[0].avgDurationMinutes").value(30.0))
                .andExpect(jsonPath("$.items[0].totalFindingsFound").value(1));
        mvc.perform(get("/api/v1/reports/dashboard").with(as(1L, REPORT_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.restaurantCompliance[?(@.id == " + storeId + ")].complianceScore").value(50.0));
    }

    /** Phiếu chưa nộp hoặc đã huỷ không được tính; nhà hàng chưa có phiếu đã nộp thì "Chưa chấm", không phải 100%. */
    @Test
    void rankingCountsOnlySubmittedInspections() throws Exception {
        String store = String.valueOf(storeId);
        for (String status : java.util.List.of("ASSIGNED", "IN_PROGRESS", "CANCELLED")) {
            long draft = jdbc.queryForObject("""
                    INSERT INTO inspections(code, restaurant_id, template_id, inspector_id, inspection_type, status)
                    VALUES (?, ?, ?, ?, 'PERIODIC', ?) RETURNING id""",
                    Long.class, status.charAt(0) + "D-" + suffix, storeId, templateId, inspectorId, status);
            jdbc.update("""
                    INSERT INTO inspection_items(inspection_id, criterion_id, criterion_code, criterion_name, group_name, base_impact, result, sort_order)
                    VALUES (?, ?, 'CR1', 'Vệ sinh sàn', 'Vệ sinh', 2, 'PASS', 1)""", draft, crit1Id);
        }
        // Chỉ phiếu đã nộp: Đạt 2 trên tổng 7 = 28,6%
        for (String status : java.util.List.of("SUBMITTED", "AWAITING_ACK", "COMPLETED")) {
            jdbc.update("UPDATE inspections SET status = ? WHERE id = ?", status, inspectionId);
            mvc.perform(get("/api/v1/reports/restaurant-rankings").param("restaurantId", store).with(as(1L, REPORT_PERMS)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.items[0].inspectionCount").value(1))
                    .andExpect(jsonPath("$.items[0].complianceRate").value(28.6));
        }

        jdbc.update("UPDATE inspections SET status = 'IN_PROGRESS' WHERE id = ?", inspectionId);
        // Còn lỗi M4 đang mở thì vẫn phải cảnh báo dù chưa có tỷ lệ
        mvc.perform(get("/api/v1/reports/restaurant-rankings").param("restaurantId", store).with(as(1L, REPORT_PERMS)))
                .andExpect(jsonPath("$.items[0].complianceRate").value(org.hamcrest.Matchers.nullValue()))
                .andExpect(jsonPath("$.items[0].rankCategory").value("Nguy cơ cao"));
        jdbc.update("DELETE FROM findings WHERE id = ?", m4FindingId);
        mvc.perform(get("/api/v1/reports/restaurant-rankings").param("restaurantId", store).with(as(1L, REPORT_PERMS)))
                .andExpect(jsonPath("$.items[0].inspectionCount").value(0))
                .andExpect(jsonPath("$.items[0].rankCategory").value("Chưa chấm"));
        mvc.perform(get("/api/v1/reports/restaurant-rankings/export-excel").param("restaurantId", store).with(as(1L, REPORT_PERMS)))
                .andExpect(status().isOk());
    }

    /** Tổng hợp tháng cũng chỉ tính phiếu đã nộp; kỳ không có phiếu nào thì không có tỷ lệ, không phải 100%. */
    @Test
    void monthlySummaryCountsOnlySubmittedInspections() throws Exception {
        String store = String.valueOf(storeId);
        for (String status : java.util.List.of("SUBMITTED", "AWAITING_ACK", "COMPLETED")) {
            jdbc.update("UPDATE inspections SET status = ? WHERE id = ?", status, inspectionId);
            mvc.perform(get("/api/v1/reports/monthly-summary").param("restaurantId", store).with(as(1L, REPORT_PERMS)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.summary.totalInspections").value(1))
                    .andExpect(jsonPath("$.summary.complianceRate").value(28.6))
                    .andExpect(jsonPath("$.summary.m4Count").value(1));
        }
        for (String status : java.util.List.of("ASSIGNED", "IN_PROGRESS", "CANCELLED")) {
            jdbc.update("UPDATE inspections SET status = ? WHERE id = ?", status, inspectionId);
            mvc.perform(get("/api/v1/reports/monthly-summary").param("restaurantId", store).with(as(1L, REPORT_PERMS)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.items.length()").value(0))
                    .andExpect(jsonPath("$.summary.totalInspections").value(0))
                    .andExpect(jsonPath("$.summary.complianceRate").value(org.hamcrest.Matchers.nullValue()));
        }
        mvc.perform(get("/api/v1/reports/monthly-summary/export-excel").param("restaurantId", store).with(as(1L, REPORT_PERMS)))
                .andExpect(status().isOk());
    }

    /** Mọi bộ lọc dùng cùng lúc trên cả 5 báo cáo (từng lỗi 500 vì câu SQL dính chữ sau tham số lọc). */
    @Test
    void everyReportAcceptsAllFilters() throws Exception {
        for (String report : java.util.List.of("monthly-summary", "restaurant-rankings", "criteria-violations", "remediations", "inspector-productivity")) {
            mvc.perform(get("/api/v1/reports/" + report)
                            .param("companyId", String.valueOf(companyId)).param("restaurantId", String.valueOf(storeId))
                            .param("inspectorId", String.valueOf(inspectorId)).param("groupId", String.valueOf(groupId))
                            .with(as(1L, REPORT_PERMS)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.items.length()").value(1));
        }
    }

    @Test
    void everyExcelReportHasLogoAndTotalRow() throws Exception {
        for (String report : java.util.List.of("monthly-summary", "restaurant-rankings", "criteria-violations", "remediations", "inspector-productivity")) {
            byte[] excel = mvc.perform(get("/api/v1/reports/" + report + "/export-excel").with(as(1L, REPORT_PERMS)))
                    .andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray();
            try (var wb = new org.apache.poi.xssf.usermodel.XSSFWorkbook(new java.io.ByteArrayInputStream(excel))) {
                var sheet = wb.getSheetAt(0);
                var lastRow = sheet.getRow(sheet.getLastRowNum());
                boolean hasTotal = java.util.stream.IntStream.range(0, 3)
                        .anyMatch(c -> "TỔNG CỘNG".equals(lastRow.getCell(c).toString()));
                assertThat(wb.getAllPictures()).as(report).hasSize(1);
                assertThat(hasTotal).as(report).isTrue();
            }
        }
    }

    @Test
    void m4PdfHasExecutiveSignatureAndRejectsOtherLevels() throws Exception {
        byte[] pdf = mvc.perform(get("/api/v1/reports/findings/" + m4FindingId + "/export-m4-pdf").with(asWithClaims(1L, REPORT_PERMS)))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray();
        String text = new com.lowagie.text.pdf.parser.PdfTextExtractor(new com.lowagie.text.pdf.PdfReader(pdf)).getTextFromPage(1);
        assertThat(text.replaceAll("\\s+", " ")).contains("BAN GIÁM ĐỐC");

        jdbc.update("UPDATE findings SET risk_level_code = 'M2' WHERE id = ?", m4FindingId);
        mvc.perform(get("/api/v1/reports/findings/" + m4FindingId + "/export-m4-pdf").with(asWithClaims(1L, REPORT_PERMS)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void testInspectionPdfExport() throws Exception {
        byte[] pdf = mvc.perform(get("/api/v1/reports/inspections/" + inspectionId + "/export-pdf").with(asWithClaims(1L, REPORT_PERMS)))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", "application/pdf"))
                .andReturn().getResponse().getContentAsByteArray();

        assertThat(pdf).isNotEmpty();
        String headerStr = new String(pdf, 0, Math.min(pdf.length, 5), StandardCharsets.US_ASCII);
        assertThat(headerStr).startsWith("%PDF");
    }

    @Test
    void inspectionPdfMatchesScreenScoreAndEmbedsPhoto() throws Exception {
        String key = evidenceKey(inspectorId);
        jdbc.update("UPDATE inspection_items SET evidence_urls = ?, comment = 'Thịt quá hạn' WHERE inspection_id = ? AND result = 'FAIL'", key, inspectionId);
        var photo = new java.io.ByteArrayOutputStream();
        javax.imageio.ImageIO.write(new java.awt.image.BufferedImage(1600, 1200, java.awt.image.BufferedImage.TYPE_INT_RGB), "jpg", photo);
        org.mockito.Mockito.when(objectStore.read(key)).thenReturn(photo.toByteArray());

        String text = pdfText(inspectionId);

        // Trọng số Đạt 2 / tổng 7 = 28,57% như màn hình, không phải 1/2 tiêu chí = 50%
        assertThat(text).contains("28,57%", "Không đạt", "M4", "Thịt quá hạn", "Hoàn thành");
        assertThat(text).doesNotContain("xem trên phần mềm");
        org.mockito.Mockito.verify(objectStore).read(key);
    }

    @Test
    void inspectionPdfWorksWithoutTemplateAndNeverFetchesExternalPhotos() throws Exception {
        jdbc.update("UPDATE inspections SET template_id = NULL, inspection_type = 'VERIFICATION' WHERE id = ?", inspectionId);
        jdbc.update("UPDATE inspection_items SET evidence_urls = 'https://example.com/a.jpg' WHERE inspection_id = ? AND result = 'FAIL'", inspectionId);

        assertThat(pdfText(inspectionId)).contains("Kiểm tra khắc phục", "Có 1 ảnh hoặc video bằng chứng, xem trên phần mềm");
        org.mockito.Mockito.verify(objectStore, org.mockito.Mockito.never()).read(org.mockito.ArgumentMatchers.anyString());
    }

    @Test
    void inspectionPdfMarksDismissedFinding() throws Exception {
        jdbc.update("UPDATE findings SET status = 'DISMISSED' WHERE id = ?", m4FindingId);

        assertThat(pdfText(inspectionId)).contains("100%", "Hạng A", "đã được bỏ sau khiếu nại");
    }

    private String pdfText(long id) throws Exception {
        byte[] pdf = mvc.perform(get("/api/v1/reports/inspections/" + id + "/export-pdf").with(asWithClaims(1L, REPORT_PERMS)))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray();
        var reader = new com.lowagie.text.pdf.PdfReader(pdf);
        var extractor = new com.lowagie.text.pdf.parser.PdfTextExtractor(reader);
        StringBuilder text = new StringBuilder();
        for (int p = 1; p <= reader.getNumberOfPages(); p++) {
            text.append(extractor.getTextFromPage(p)).append(' ');
        }
        return text.toString().replaceAll("\\s+", " ");
    }

    @Test
    void testM4AlertPdfExport() throws Exception {
        byte[] pdf = mvc.perform(get("/api/v1/reports/findings/" + m4FindingId + "/export-m4-pdf").with(asWithClaims(1L, REPORT_PERMS)))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", "application/pdf"))
                .andReturn().getResponse().getContentAsByteArray();

        assertThat(pdf).isNotEmpty();
        String headerStr = new String(pdf, 0, Math.min(pdf.length, 5), StandardCharsets.US_ASCII);
        assertThat(headerStr).startsWith("%PDF");
    }

    @Test
    void testAccessControlDeniedWithoutPermission() throws Exception {
        mvc.perform(get("/api/v1/reports/monthly-summary").with(as(1L, "unrelated:perm")))
                .andExpect(status().isForbidden());
    }

    private long insertUser(String prefix, String roleCode) {
        Long id = jdbc.queryForObject("""
                INSERT INTO users (username, password_hash, full_name, active) VALUES (?, '{noop}x', ?, true) RETURNING id
                """, Long.class, prefix + "_" + suffix.toLowerCase(), "Test " + prefix + " " + suffix);
        jdbc.update("INSERT INTO user_roles (user_id, role_id) SELECT ?, id FROM roles WHERE code = ?", id, roleCode);
        return id;
    }
}
