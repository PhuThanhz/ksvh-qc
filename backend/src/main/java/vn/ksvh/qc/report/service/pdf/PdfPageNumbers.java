package vn.ksvh.qc.report.service.pdf;

import com.lowagie.text.Document;
import com.lowagie.text.pdf.BaseFont;
import com.lowagie.text.pdf.PdfContentByte;
import com.lowagie.text.pdf.PdfPageEventHelper;
import com.lowagie.text.pdf.PdfTemplate;
import com.lowagie.text.pdf.PdfWriter;
import lombok.RequiredArgsConstructor;

import java.awt.Color;

/** Chân trang "Trang 1/3". Tổng số trang chỉ biết khi đóng file nên chừa ô trống rồi điền sau. */
@RequiredArgsConstructor
class PdfPageNumbers extends PdfPageEventHelper {

    private static final float SIZE = 8.5f;
    private static final float TOTAL_WIDTH = 10f;

    private final BaseFont font;
    private final Color color;
    private PdfTemplate total;

    @Override
    public void onOpenDocument(PdfWriter writer, Document document) {
        total = writer.getDirectContent().createTemplate(TOTAL_WIDTH, SIZE * 2);
    }

    @Override
    public void onEndPage(PdfWriter writer, Document document) {
        PdfContentByte canvas = writer.getDirectContent();
        String text = "Trang " + writer.getPageNumber() + "/";
        float y = document.bottom() - 20f;
        float x = document.right() - TOTAL_WIDTH;
        show(canvas, text, x - font.getWidthPoint(text, SIZE), y);
        canvas.addTemplate(total, x, y);
    }

    @Override
    public void onCloseDocument(PdfWriter writer, Document document) {
        show(total, String.valueOf(writer.getPageNumber() - 1), 0, 0);
    }

    private void show(PdfContentByte canvas, String text, float x, float y) {
        canvas.beginText();
        canvas.setFontAndSize(font, SIZE);
        canvas.setColorFill(color);
        canvas.setTextMatrix(x, y);
        canvas.showText(text);
        canvas.endText();
    }
}
