package vn.ksvh.qc.media.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import vn.ksvh.qc.media.api.PhotoReadApi;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Optional;
import java.util.regex.Pattern;

@Slf4j
@Service
@RequiredArgsConstructor
class PhotoReadService implements PhotoReadApi {

    /** Chỉ nhận key do server cấp, không bao giờ tải đường dẫn ngoài (tránh bị lợi dụng gọi vào mạng nội bộ). */
    private static final Pattern KEY = Pattern.compile("^photos/\\d{4}/\\d{2}/u\\d+/[0-9a-f-]{36}\\.(?:jpg|png|webp)$");

    private final ObjectStore store;

    @Override
    public Optional<byte[]> readThumbnail(String objectKey, int maxPixels) {
        if (objectKey == null || !KEY.matcher(objectKey).matches()) {
            return Optional.empty();
        }
        try {
            byte[] raw = store.read(objectKey);
            return raw == null ? Optional.empty() : shrink(raw, maxPixels);
        } catch (IOException | RuntimeException e) {
            log.warn("Không đọc được ảnh bằng chứng {}: {}", objectKey, e.getMessage());
            return Optional.empty();
        }
    }

    private static Optional<byte[]> shrink(byte[] raw, int maxPixels) throws IOException {
        try (ImageInputStream in = ImageIO.createImageInputStream(new ByteArrayInputStream(raw))) {
            var readers = ImageIO.getImageReaders(in);
            if (!readers.hasNext()) {
                return Optional.empty();
            }
            ImageReader reader = readers.next();
            try {
                reader.setInput(in);
                // Đọc thưa điểm ảnh ngay từ đầu để ảnh rất lớn không chiếm hết bộ nhớ
                int longest = Math.max(reader.getWidth(0), reader.getHeight(0));
                int step = Math.max(1, longest / (maxPixels * 2));
                var param = reader.getDefaultReadParam();
                param.setSourceSubsampling(step, step, 0, 0);
                return Optional.of(toJpeg(reader.read(0, param), maxPixels));
            } finally {
                reader.dispose();
            }
        }
    }

    private static byte[] toJpeg(BufferedImage src, int maxPixels) throws IOException {
        double scale = Math.min(1.0, (double) maxPixels / Math.max(src.getWidth(), src.getHeight()));
        int w = Math.max(1, (int) Math.round(src.getWidth() * scale));
        int h = Math.max(1, (int) Math.round(src.getHeight() * scale));
        BufferedImage out = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = out.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
        g.drawImage(src, 0, 0, w, h, Color.WHITE, null);
        g.dispose();
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        ImageIO.write(out, "jpg", bytes);
        return bytes.toByteArray();
    }
}
