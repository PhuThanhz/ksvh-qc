package vn.ksvh.qc.notification.push;

import javax.crypto.Cipher;
import javax.crypto.KeyAgreement;
import javax.crypto.Mac;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.io.ByteArrayOutputStream;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.SecureRandom;
import java.security.interfaces.ECPrivateKey;
import java.security.interfaces.ECPublicKey;
import java.util.Arrays;

/**
 * Mã hoá nội dung Web Push theo RFC 8291 (Content-Encoding: aes128gcm, RFC 8188), chỉ dùng JDK.
 * Mỗi tin dùng một cặp khoá tạm và salt ngẫu nhiên; chỉ trình duyệt giữ khoá riêng (p256dh) mới giải được.
 */
final class WebPushCrypto {

    /** Kích thước bản ghi khai báo trong header (một bản ghi duy nhất, tin ≤ 4 KB). */
    private static final int RECORD_SIZE = 4096;
    /** Dịch vụ push giới hạn khoảng 4 KB; chừa chỗ cho header 86 byte + tag 16 byte + delimiter. */
    static final int MAX_PLAINTEXT = 3993;

    private static final SecureRandom RANDOM = new SecureRandom();

    private WebPushCrypto() {
    }

    /** Mã hoá cho một thiết bị: userPublic = khoá p256dh (65 byte), authSecret = auth (16 byte). */
    static byte[] encrypt(byte[] plaintext, byte[] userPublic, byte[] authSecret) throws GeneralSecurityException {
        KeyPairGenerator gen = KeyPairGenerator.getInstance("EC");
        gen.initialize(EcKeys.P256, RANDOM);
        KeyPair ephemeral = gen.generateKeyPair();
        byte[] salt = new byte[16];
        RANDOM.nextBytes(salt);
        return encrypt(plaintext, userPublic, authSecret, (ECPrivateKey) ephemeral.getPrivate(),
                (ECPublicKey) ephemeral.getPublic(), salt);
    }

    /** Bản xác định (cố định khoá tạm và salt) để kiểm bằng dữ liệu mẫu RFC 8291 Phụ lục A. */
    static byte[] encrypt(byte[] plaintext, byte[] userPublic, byte[] authSecret,
                          ECPrivateKey serverPrivate, ECPublicKey serverPublic, byte[] salt) throws GeneralSecurityException {
        if (plaintext.length > MAX_PLAINTEXT) {
            throw new GeneralSecurityException("Nội dung thông báo quá dài");
        }
        if (authSecret.length != 16 || salt.length != 16) {
            throw new GeneralSecurityException("auth và salt phải dài 16 byte");
        }
        byte[] serverPublicRaw = EcKeys.uncompressed(serverPublic);

        KeyAgreement agreement = KeyAgreement.getInstance("ECDH");
        agreement.init(serverPrivate);
        agreement.doPhase(EcKeys.publicKey(userPublic), true);
        byte[] ecdhSecret = agreement.generateSecret();

        // IKM = HKDF(auth_secret, ecdh_secret, "WebPush: info" ‖ 0x00 ‖ ua_public ‖ as_public, 32)
        byte[] keyInfo = concat("WebPush: info\0".getBytes(StandardCharsets.US_ASCII), userPublic, serverPublicRaw);
        byte[] ikm = expand(extract(authSecret, ecdhSecret), keyInfo, 32);

        byte[] prk = extract(salt, ikm);
        byte[] cek = expand(prk, "Content-Encoding: aes128gcm\0".getBytes(StandardCharsets.US_ASCII), 16);
        byte[] nonce = expand(prk, "Content-Encoding: nonce\0".getBytes(StandardCharsets.US_ASCII), 12);

        // Bản ghi cuối cùng: nội dung ‖ 0x02 (không đệm thêm)
        byte[] padded = Arrays.copyOf(plaintext, plaintext.length + 1);
        padded[plaintext.length] = 0x02;
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(cek, "AES"), new GCMParameterSpec(128, nonce));
        byte[] ciphertext = cipher.doFinal(padded);

        // Header: salt(16) ‖ rs(4) ‖ idlen(1) ‖ keyid(as_public 65)
        ByteBuffer header = ByteBuffer.allocate(16 + 4 + 1 + serverPublicRaw.length);
        header.put(salt).putInt(RECORD_SIZE).put((byte) serverPublicRaw.length).put(serverPublicRaw);
        return concat(header.array(), ciphertext);
    }

    static byte[] extract(byte[] salt, byte[] ikm) throws GeneralSecurityException {
        return hmac(salt, ikm);
    }

    /** HKDF-Expand cho độ dài ≤ 32 (một vòng HMAC là đủ). */
    static byte[] expand(byte[] prk, byte[] info, int length) throws GeneralSecurityException {
        return Arrays.copyOf(hmac(prk, concat(info, new byte[]{1})), length);
    }

    private static byte[] hmac(byte[] key, byte[] data) throws GeneralSecurityException {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(key, "HmacSHA256"));
        return mac.doFinal(data);
    }

    static byte[] concat(byte[]... parts) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        for (byte[] p : parts) {
            out.writeBytes(p);
        }
        return out.toByteArray();
    }
}
