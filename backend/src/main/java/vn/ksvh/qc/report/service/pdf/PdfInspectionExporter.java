package vn.ksvh.qc.report.service.pdf;

import com.lowagie.text.Chunk;
import com.lowagie.text.Document;
import com.lowagie.text.DocumentException;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.Image;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Rectangle;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import vn.ksvh.qc.inspection.api.InspectionReport;
import vn.ksvh.qc.inspection.api.InspectionReport.FailedItem;
import vn.ksvh.qc.inspection.api.InspectionReportApi;
import vn.ksvh.qc.media.api.PhotoReadApi;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;

/** Biên bản kiểm tra khổ A4, cùng bố cục với bản "In biên bản" trên web (InspectionPrintDocument.tsx): sửa một bên thì sửa cả hai. */
@Component
@RequiredArgsConstructor
public class PdfInspectionExporter {

    private static final Color INK = new Color(26, 26, 28);
    private static final Color MUTED = new Color(85, 85, 91);
    private static final Color LINE = new Color(214, 214, 218);
    private static final Color LINE_STRONG = new Color(180, 180, 186);
    private static final Color BAD = new Color(179, 38, 30);
    private static final float MARGIN = 42.5f;
    private static final float PHOTO_WIDTH = 90f;
    private static final float PHOTO_HEIGHT = 70f;
    private static final int PHOTOS_PER_ROW = 4;
    /** Đủ nét khi in ở cỡ ảnh trên mà file vẫn nhẹ. */
    private static final int PHOTO_PIXELS = 480;

    private final InspectionReportApi reports;
    private final PhotoReadApi photos;
    private final PdfLayoutSupport layout;

    public byte[] generateInspectionPdf(Long inspectionId) {
        InspectionReport report = reports.getReport(inspectionId);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        Document doc = new Document(PageSize.A4, MARGIN, MARGIN, MARGIN, 52f);
        try {
            PdfWriter writer = PdfWriter.getInstance(doc, out);
            writer.setPageEvent(new PdfPageNumbers(plain(9, MUTED).getBaseFont(), MUTED));
            doc.addTitle("Biên bản kiểm tra " + report.code());
            doc.open();
            addLetterhead(doc, report);
            addTitle(doc, report);
            addInfo(doc, report);
            addResults(doc, report);
            startNewPageIfCramped(doc, writer);
            addFailedItems(doc, report.failedItems());
            if (report.notes() != null && !report.notes().isBlank()) {
                startNewPageIfCramped(doc, writer);
                doc.add(heading("Ghi chú của chuyên viên"));
                doc.add(text(report.notes(), plain(10, INK)));
            }
            addOpinionAndSignatures(doc, report);
            doc.close();
            return out.toByteArray();
        } catch (DocumentException | IOException e) {
            throw new IllegalStateException("Lỗi tạo file PDF phiếu chấm", e);
        }
    }

    /** Gần hết trang thì sang trang mới, để tiêu đề mục không đứng một mình ở cuối trang. */
    private static void startNewPageIfCramped(Document doc, PdfWriter writer) {
        if (writer.getVerticalPosition(true) < doc.bottom() + 80) {
            doc.newPage();
        }
    }

    private void addLetterhead(Document doc, InspectionReport r) throws IOException {
        Image logo = Image.getInstance(new ClassPathResource("report/logo.png").getContentAsByteArray());
        logo.scaleToFit(34, 34);
        PdfPCell logoCell = cell();
        logoCell.addElement(logo);
        PdfPCell org = cell();
        org.setPaddingLeft(6);
        org.addElement(text("Phòng Kiểm soát Vận hành", bold(11.5f, INK)));
        org.addElement(text("KSVH QC", plain(9.5f, MUTED)));
        PdfPCell labels = cell();
        PdfPCell values = cell();
        String[][] refs = {
                {"Số phiếu", r.code()},
                {"Ngày", layout.formatInstant(r.submittedAt() != null ? r.submittedAt() : r.createdAt()).split(" ")[0]},
                {"Trạng thái", InspectionReportText.status(r.status())}};
        for (String[] ref : refs) {
            labels.addElement(text(ref[0], plain(9.5f, MUTED)));
            values.addElement(text(ref[1], bold(9.5f, INK)));
        }
        PdfPTable table = table(8, 52, 13, 27);
        for (PdfPCell c : List.of(logoCell, org, labels, values)) {
            c.setPaddingBottom(14);
            border(c, Rectangle.BOTTOM, INK, 1.2f);
            table.addCell(c);
        }
        doc.add(table);
    }

    private void addTitle(Document doc, InspectionReport r) {
        Paragraph title = text("Biên bản kiểm tra nhà hàng", bold(20, INK));
        title.setSpacingBefore(14);
        doc.add(title);
        Paragraph name = text(orNone(r.restaurantName()), bold(13, INK));
        name.setSpacingBefore(4);
        doc.add(name);
        if (r.templateName() != null) {
            doc.add(text(r.templateName(), plain(10, MUTED)));
        }
    }

    private void addInfo(Document doc, InspectionReport r) {
        doc.add(heading("Thông tin kiểm tra"));
        PdfPTable table = table(19, 21, 4, 16, 40);
        String[][] rows = {
                {"Chuyên viên kiểm tra", orNone(r.inspectorName()), "Loại kiểm tra", InspectionReportText.kind(r)},
                {"Bắt đầu", layout.formatInstant(r.checkinAt()), "Nộp phiếu", layout.formatInstant(r.submittedAt())},
                {"Thời lượng", InspectionReportText.duration(r.checkinAt(), r.submittedAt()), "Vị trí khi bắt đầu", InspectionReportText.location(r)}};
        for (int i = 0; i < rows.length; i++) {
            int sides = i == 0 ? Rectangle.TOP | Rectangle.BOTTOM : Rectangle.BOTTOM;
            table.addCell(infoCell(rows[i][0], false, sides));
            table.addCell(infoCell(rows[i][1], true, sides));
            table.addCell(cell());
            table.addCell(infoCell(rows[i][2], false, sides));
            table.addCell(infoCell(rows[i][3], true, sides));
        }
        doc.add(table);
    }

    private PdfPCell infoCell(String value, boolean strong, int sides) {
        PdfPCell c = cell();
        Paragraph p = text(value, strong ? bold(9.5f, INK) : plain(9.5f, MUTED));
        p.setAlignment(strong ? Element.ALIGN_RIGHT : Element.ALIGN_LEFT);
        c.addElement(p);
        c.setPaddingTop(3);
        c.setPaddingBottom(7);
        border(c, sides, LINE, 0.5f);
        return c;
    }

    private void addResults(Document doc, InspectionReport r) {
        doc.add(heading("Kết quả"));
        boolean m4 = "M4".equals(r.maxRiskLevel());
        String grade = InspectionReportText.grade(r.complianceScore(), r.maxRiskLevel());
        PdfPTable table = table(1, 1, 1, 1);
        table.setKeepTogether(true);
        table.addCell(resultCell("Điểm tuân thủ", InspectionReportText.score(r.complianceScore()), false));
        table.addCell(resultCell("Xếp hạng", grade, InspectionReportText.FAILED.equals(grade)));
        table.addCell(resultCell("Mức rủi ro cao nhất", r.maxRiskLevel() == null ? "Không có" : r.maxRiskLevel(), m4));
        table.addCell(resultCell("Tổng điểm rủi ro", String.valueOf(r.totalRiskScore()), false));
        doc.add(table);
        String summary = "Đã kiểm tra %d tiêu chí: %d đạt, %d không đạt, %d không áp dụng."
                .formatted(r.totalCriteria(), r.passedCriteria(), r.failedCriteria(), r.naCriteria());
        Paragraph p = text(m4 ? summary + " Phiếu có vi phạm mức M4 nên xếp loại Không đạt, không phụ thuộc điểm tuân thủ." : summary, plain(10, INK));
        p.setSpacingBefore(7);
        doc.add(p);
    }

    private PdfPCell resultCell(String label, String value, boolean bad) {
        PdfPCell c = cell();
        c.setPaddingLeft(10);
        c.setPaddingTop(6);
        c.setPaddingBottom(11);
        c.addElement(text(label, plain(9, MUTED)));
        Paragraph v = text(value, bold(15, bad ? BAD : INK));
        v.setLeading(20);
        c.addElement(v);
        border(c, Rectangle.BOX, LINE_STRONG, 0.5f);
        return c;
    }

    private void addFailedItems(Document doc, List<FailedItem> items) throws IOException {
        doc.add(heading("Tiêu chí không đạt" + (items.isEmpty() ? "" : " (" + items.size() + ")")));
        if (items.isEmpty()) {
            doc.add(text("Không ghi nhận tiêu chí nào không đạt.", plain(10, INK)));
            return;
        }
        PdfPTable table = table(7, 76, 17);
        table.setHeaderRows(1);
        table.addCell(headCell("STT", Element.ALIGN_LEFT));
        table.addCell(headCell("Tiêu chí và ghi nhận", Element.ALIGN_LEFT));
        table.addCell(headCell("Mức ảnh hưởng", Element.ALIGN_RIGHT));
        for (int i = 0; i < items.size(); i++) {
            FailedItem item = items.get(i);
            table.addCell(rowCell(text(String.valueOf(i + 1), plain(10, INK))));
            table.addCell(itemCell(item));
            Paragraph impact = text(item.baseImpact() + "/5", plain(10, INK));
            impact.setAlignment(Element.ALIGN_RIGHT);
            table.addCell(rowCell(impact));
        }
        doc.add(table);
    }

    private PdfPCell headCell(String label, int align) {
        PdfPCell c = cell();
        Paragraph p = text(label, bold(9, MUTED));
        p.setAlignment(align);
        c.addElement(p);
        c.setPaddingBottom(6);
        border(c, Rectangle.BOTTOM, INK, 0.8f);
        return c;
    }

    private PdfPCell rowCell(Element... content) {
        PdfPCell c = cell();
        for (Element e : content) {
            c.addElement(e);
        }
        c.setPaddingTop(5);
        c.setPaddingBottom(9);
        border(c, Rectangle.BOTTOM, LINE, 0.5f);
        return c;
    }

    private PdfPCell itemCell(FailedItem item) throws IOException {
        List<Element> content = new ArrayList<>();
        content.add(text(item.criterionName(), bold(10, INK)));
        content.add(text(item.groupName() == null ? item.criterionCode() : item.criterionCode() + " · " + item.groupName(), plain(9, MUTED)));
        if (item.dismissed()) {
            content.add(text("Lỗi đã được bỏ sau khiếu nại, không tính vào điểm", bold(9, MUTED)));
        }
        if (item.comment() != null && !item.comment().isBlank()) {
            Paragraph comment = text(item.comment(), plain(10, INK));
            comment.setSpacingBefore(3);
            content.add(comment);
        }
        List<Image> images = new ArrayList<>();
        for (String key : item.evidenceKeys()) {
            var photo = photos.readThumbnail(key, PHOTO_PIXELS);
            if (photo.isPresent()) {
                Image image = Image.getInstance(photo.get());
                image.scaleToFit(PHOTO_WIDTH, PHOTO_HEIGHT);
                images.add(image);
            }
        }
        if (!images.isEmpty()) {
            content.add(photoGrid(images));
        }
        int missing = item.evidenceKeys().size() - images.size();
        if (missing > 0) {
            content.add(text("Có %d ảnh hoặc video bằng chứng%s, xem trên phần mềm".formatted(missing, images.isEmpty() ? "" : " khác"), plain(9, MUTED)));
        }
        return rowCell(content.toArray(Element[]::new));
    }

    private PdfPTable photoGrid(List<Image> images) {
        PdfPTable grid = new PdfPTable(PHOTOS_PER_ROW);
        grid.setWidthPercentage(100);
        grid.setSpacingBefore(6);
        for (Image image : images) {
            PdfPCell c = new PdfPCell(image, false);
            c.setBorder(Rectangle.NO_BORDER);
            c.setPadding(0);
            c.setPaddingBottom(5);
            grid.addCell(c);
        }
        grid.completeRow();
        for (PdfPCell c : grid.getRow(grid.size() - 1).getCells()) {
            if (c != null) {
                c.setBorder(Rectangle.NO_BORDER);
            }
        }
        return grid;
    }

    /** Một khối không tách trang: chữ ký không nằm lẻ loi một tờ. Ý kiến để trống cho nhà hàng tự ghi. */
    private void addOpinionAndSignatures(Document doc, InspectionReport r) {
        PdfPCell block = cell();
        block.addElement(heading("Ý kiến của nhà hàng"));
        PdfPTable lines = table(1);
        for (int i = 0; i < 3; i++) {
            PdfPCell line = cell();
            line.setFixedHeight(21);
            border(line, Rectangle.BOTTOM, LINE_STRONG, 0.5f);
            lines.addCell(line);
        }
        block.addElement(lines);

        PdfPTable signs = table(46, 8, 46);
        signs.setSpacingBefore(18);
        signs.addCell(signCell("Đại diện nhà hàng", " "));
        signs.addCell(cell());
        signs.addCell(signCell("Chuyên viên kiểm tra", orNone(r.inspectorName())));
        block.addElement(signs);

        PdfPTable wrapper = table(1);
        wrapper.setKeepTogether(true);
        wrapper.setSpacingBefore(14);
        wrapper.addCell(block);
        doc.add(wrapper);
    }

    private PdfPCell signCell(String role, String name) {
        PdfPTable inner = table(1);
        PdfPCell top = cell();
        top.setFixedHeight(90);
        top.addElement(centered(text(role, bold(10, INK))));
        top.addElement(centered(text("Ký và ghi rõ họ tên", plain(9, MUTED))));
        border(top, Rectangle.BOTTOM, LINE_STRONG, 0.5f);
        inner.addCell(top);
        PdfPCell bottom = cell();
        bottom.addElement(centered(text(name, bold(10, INK))));
        inner.addCell(bottom);
        PdfPCell c = cell();
        c.addElement(inner);
        return c;
    }

    private static Paragraph centered(Paragraph p) {
        p.setAlignment(Element.ALIGN_CENTER);
        return p;
    }

    private Paragraph heading(String value) {
        Paragraph p = text(value, bold(11.5f, INK));
        p.setSpacingBefore(14);
        p.setSpacingAfter(8);
        return p;
    }

    private static Paragraph text(String value, Font font) {
        Paragraph p = new Paragraph(new Chunk(value, font));
        p.setLeading(font.getSize() * 1.45f);
        return p;
    }

    private static PdfPTable table(float... widths) {
        PdfPTable t = new PdfPTable(widths);
        t.setWidthPercentage(100);
        return t;
    }

    private static PdfPCell cell() {
        PdfPCell c = new PdfPCell();
        c.setBorder(Rectangle.NO_BORDER);
        c.setPadding(0);
        return c;
    }

    private static void border(PdfPCell c, int sides, Color color, float width) {
        c.setBorder(sides);
        c.setBorderColor(color);
        c.setBorderWidth(width);
    }

    private Font plain(float size, Color color) {
        return layout.face(size, false, color);
    }

    private Font bold(float size, Color color) {
        return layout.face(size, true, color);
    }

    private static String orNone(String value) {
        return value == null || value.isBlank() ? InspectionReportText.NONE : value;
    }
}
