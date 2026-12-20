package vn.ksvh.qc.report.service.pdf;

import com.lowagie.text.*;
import com.lowagie.text.Font;
import com.lowagie.text.pdf.BaseFont;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import org.springframework.util.StreamUtils;

import java.awt.Color;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;

@Slf4j
@Component
public class PdfLayoutSupport {

    public static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    public static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    public static final DateTimeFormatter DATETIME_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

    private BaseFont regularBaseFont;
    private BaseFont boldBaseFont;

    private synchronized void initFonts() {
        if (regularBaseFont != null && boldBaseFont != null) {
            return;
        }
        try {
            ClassPathResource regRes = new ClassPathResource("fonts/BeVietnamPro-Regular.ttf");
            byte[] regBytes = StreamUtils.copyToByteArray(regRes.getInputStream());
            regularBaseFont = BaseFont.createFont("BeVietnamPro-Regular.ttf", BaseFont.IDENTITY_H, BaseFont.EMBEDDED, true, regBytes, null);

            ClassPathResource boldRes = new ClassPathResource("fonts/BeVietnamPro-Bold.ttf");
            byte[] boldBytes = StreamUtils.copyToByteArray(boldRes.getInputStream());
            boldBaseFont = BaseFont.createFont("BeVietnamPro-Bold.ttf", BaseFont.IDENTITY_H, BaseFont.EMBEDDED, true, boldBytes, null);
        } catch (Exception e) {
            log.warn("Không thể nạp font tiếng Việt Be Vietnam Pro từ classpath, dùng font mặc định: {}", e.getMessage());
            try {
                regularBaseFont = BaseFont.createFont(BaseFont.HELVETICA, BaseFont.CP1252, BaseFont.NOT_EMBEDDED);
                boldBaseFont = BaseFont.createFont(BaseFont.HELVETICA_BOLD, BaseFont.CP1252, BaseFont.NOT_EMBEDDED);
            } catch (Exception ex) {
                throw new IllegalStateException("Lỗi khởi tạo font PDF", ex);
            }
        }
    }

    public Font font(float size, int style, Color color) {
        initFonts();
        BaseFont bf = (style == Font.BOLD) ? boldBaseFont : regularBaseFont;
        return new Font(bf, size, style, color);
    }

    /** Dùng đúng nét chữ của font, không để thư viện tự tô đậm thêm như {@link #font}. */
    public Font face(float size, boolean bold, Color color) {
        initFonts();
        return new Font(bold ? boldBaseFont : regularBaseFont, size, Font.NORMAL, color);
    }

    public void addTableRow(PdfPTable table, String label, String value) {
        PdfPCell c1 = new PdfPCell(new Phrase(label, font(9f, Font.BOLD, Color.DARK_GRAY)));
        c1.setBackgroundColor(new Color(245, 247, 250));
        c1.setPadding(5);
        table.addCell(c1);

        PdfPCell c2 = new PdfPCell(new Phrase(value != null ? value : "", font(9f, Font.NORMAL, Color.BLACK)));
        c2.setPadding(5);
        table.addCell(c2);
    }

    public String str(Object val) {
        return val != null ? String.valueOf(val) : "—";
    }

    public String formatDate(Object val) {
        if (val instanceof LocalDate d) return d.format(DATE_FMT);
        if (val instanceof java.sql.Date d) return d.toLocalDate().format(DATE_FMT);
        return val != null ? String.valueOf(val) : "—";
    }

    public String formatInstant(Object val) {
        if (val instanceof Instant i) return DATETIME_FMT.format(i.atZone(VN_ZONE));
        if (val instanceof java.sql.Timestamp ts) return DATETIME_FMT.format(ts.toInstant().atZone(VN_ZONE));
        return val != null ? String.valueOf(val) : "—";
    }
}
