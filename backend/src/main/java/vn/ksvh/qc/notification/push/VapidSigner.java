package vn.ksvh.qc.notification.push;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.Signature;
import java.security.interfaces.ECPrivateKey;
import java.security.interfaces.ECPublicKey;
import java.time.Duration;
import java.time.Instant;

/**
 * Header Authorization VAPID (RFC 8292): JWT ES256 ký bằng khoá riêng của máy chủ,
 * để dịch vụ push biết tin đến từ đúng máy chủ đã đăng ký khoá công khai với trình duyệt.
 */
final class VapidSigner {

    /** Dịch vụ push không chấp nhận exp quá 24 giờ; dùng 12 giờ. */
    private static final Duration TOKEN_TTL = Duration.ofHours(12);

    private final ECPrivateKey privateKey;
    private final String publicKeyB64;
    private final String subject;

    VapidSigner(byte[] publicKey, byte[] privateKey, String subject) throws GeneralSecurityException {
        this.privateKey = EcKeys.privateKey(privateKey);
        ECPublicKey pub = EcKeys.publicKey(publicKey); // kiểm tra khoá hợp lệ
        this.publicKeyB64 = EcKeys.b64(EcKeys.uncompressed(pub));
        this.subject = subject;
    }

    String publicKey() {
        return publicKeyB64;
    }

    /** Giá trị header Authorization cho endpoint, ví dụ "vapid t=eyJ..., k=BP4z...". */
    String authorization(URI endpoint, Instant now) throws GeneralSecurityException {
        String audience = endpoint.getScheme() + "://" + endpoint.getRawAuthority();
        String header = EcKeys.b64("{\"typ\":\"JWT\",\"alg\":\"ES256\"}".getBytes(StandardCharsets.UTF_8));
        String claims = EcKeys.b64(("{\"aud\":\"" + audience + "\",\"exp\":" + now.plus(TOKEN_TTL).getEpochSecond()
                + ",\"sub\":\"" + subject + "\"}").getBytes(StandardCharsets.UTF_8));
        String signingInput = header + "." + claims;
        // Định dạng P1363 = R ‖ S (64 byte), đúng chuẩn JWS; mặc định Java là DER.
        Signature signer = Signature.getInstance("SHA256withECDSAinP1363Format");
        signer.initSign(privateKey);
        signer.update(signingInput.getBytes(StandardCharsets.US_ASCII));
        return "vapid t=" + signingInput + "." + EcKeys.b64(signer.sign()) + ", k=" + publicKeyB64;
    }
}
