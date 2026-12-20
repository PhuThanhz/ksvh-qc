package vn.ksvh.qc.media.api;

import java.util.Optional;

/** Cho module khác đọc ảnh bằng chứng trong kho để nhúng vào file xuất ra. Nơi gọi tự kiểm tra quyền xem phiếu. */
public interface PhotoReadApi {

    /**
     * @return ảnh JPEG đã thu nhỏ; rỗng khi là video, đường dẫn ngoài, ảnh hỏng hoặc kho ảnh không đọc được
     */
    Optional<byte[]> readThumbnail(String objectKey, int maxPixels);
}
