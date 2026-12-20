package vn.ksvh.qc.media.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import vn.ksvh.qc.media.api.AvatarApi;
import vn.ksvh.qc.media.config.StorageProperties;
import vn.ksvh.qc.shared.error.BusinessException;
import vn.ksvh.qc.shared.error.ErrorCode;

import java.util.Map;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
class AvatarService implements AvatarApi {

    private static final Map<String, String> EXT = Map.of("image/jpeg", "jpg", "image/png", "png", "image/webp", "webp");
    /** Trình duyệt đã cắt vuông và nén, ảnh thường dưới 100 KB; chừa dư cho máy không nén được. */
    static final long MAX_BYTES = 2 * 1024 * 1024L;
    private static final Pattern KEY = Pattern.compile(
            "^avatars/([ue]\\d+)/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.(?:jpg|png|webp)$");

    private final S3Presigner presigner;
    private final StorageProperties props;
    private final ObjectStore store;

    @Override
    public AvatarUpload presign(String contentType, long sizeBytes, Owner owner) {
        String ext = EXT.get(contentType);
        if (ext == null) {
            throw invalid("Ảnh đại diện chỉ nhận JPEG, PNG hoặc WEBP");
        }
        if (sizeBytes > MAX_BYTES) {
            throw new BusinessException(ErrorCode.PAYLOAD_TOO_LARGE, "Ảnh đại diện vượt quá dung lượng cho phép (tối đa 2MB)");
        }
        String key = "avatars/%s/%s.%s".formatted(owner.folder(), UUID.randomUUID(), ext);
        // Ký cả dung lượng: link chỉ nhận đúng số byte đã khai báo, không tải lén tệp lớn hơn.
        PutObjectRequest put = PutObjectRequest.builder()
                .bucket(props.bucket()).key(key).contentType(contentType).contentLength(sizeBytes).build();
        var presigned = presigner.presignPutObject(p -> p.signatureDuration(props.presignTtl()).putObjectRequest(put));
        return new AvatarUpload(presigned.url().toString(), key, presigned.expiration());
    }

    @Override
    public void requireUploaded(String objectKey, Owner owner) {
        Matcher m = KEY.matcher(objectKey);
        if (!m.matches() || !m.group(1).equals(owner.folder())) {
            throw invalid("Ảnh đại diện phải được tải lên qua ứng dụng cho đúng người này");
        }
        boolean exists;
        try {
            exists = store.exists(objectKey);
        } catch (RuntimeException e) {
            throw invalid("Không kiểm tra được ảnh trên kho lưu trữ, vui lòng thử lại");
        }
        if (!exists) {
            throw invalid("Ảnh chưa tải lên xong, vui lòng thử lại");
        }
    }

    private static BusinessException invalid(String message) {
        return new BusinessException(ErrorCode.AVATAR_INVALID, message);
    }
}
