package vn.ksvh.qc.notification.push;

import org.junit.jupiter.api.Test;

import javax.crypto.Cipher;
import javax.crypto.KeyAgreement;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.net.URI;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.KeyPairGenerator;
import java.security.Signature;
import java.security.interfaces.ECPrivateKey;
import java.security.interfaces.ECPublicKey;
import java.time.Instant;
import java.util.Arrays;
import java.util.Base64;

import static org.assertj.core.api.Assertions.assertThat;

/** Kiểm phần mã hoá / ký tự viết bằng dữ liệu mẫu chính thức và giải mã ngược như trình duyệt. */
class WebPushCryptoTests {

    // RFC 8291 Phụ lục A
    private static final String PLAINTEXT = "When I grow up, I want to be a watermelon";
    private static final String AS_PUBLIC = "BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8";
    private static final String AS_PRIVATE = "yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw";
    private static final String UA_PUBLIC = "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4";
    private static final String UA_PRIVATE = "q1dXpw3UpT5VOmu_cf_v6ih07Aems3njxI-JWgLcM94";
    private static final String SALT = "DGv6ra1nlYgDCS1FRnbzlw";
    private static final String AUTH = "BTBZMqHH6r4Tts7J_aSIgg";
    private static final String EXPECTED = "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN";

    @Test
    void matchesRfc8291TestVector() throws Exception {
        byte[] out = WebPushCrypto.encrypt(PLAINTEXT.getBytes(StandardCharsets.US_ASCII), b(UA_PUBLIC), b(AUTH),
                EcKeys.privateKey(b(AS_PRIVATE)), EcKeys.publicKey(b(AS_PUBLIC)), b(SALT));
        assertThat(EcKeys.b64(out)).isEqualTo(EXPECTED);
    }

    @Test
    void randomEncryptionDecryptsLikeABrowser() throws Exception {
        String message = "{\"title\":\"Kế hoạch mới\",\"body\":\"Bạn được giao chấm 3 nhà hàng\"}";
        byte[] out = WebPushCrypto.encrypt(message.getBytes(StandardCharsets.UTF_8), b(UA_PUBLIC), b(AUTH));
        assertThat(new String(decrypt(out, b(UA_PUBLIC), b(UA_PRIVATE), b(AUTH)), StandardCharsets.UTF_8)).isEqualTo(message);
    }

    @Test
    void vapidTokenIsVerifiableWithPublicKey() throws Exception {
        KeyPairGenerator gen = KeyPairGenerator.getInstance("EC");
        gen.initialize(EcKeys.P256);
        var kp = gen.generateKeyPair();
        byte[] pub = EcKeys.uncompressed((ECPublicKey) kp.getPublic());
        byte[] d = ((ECPrivateKey) kp.getPrivate()).getS().toByteArray();
        byte[] d32 = Arrays.copyOfRange(d, Math.max(0, d.length - 32), d.length);

        VapidSigner signer = new VapidSigner(pub, d32, "mailto:admin@example.com");
        String header = signer.authorization(URI.create("https://fcm.googleapis.com/fcm/send/abc"), Instant.ofEpochSecond(1_700_000_000));

        assertThat(header).startsWith("vapid t=").endsWith(", k=" + EcKeys.b64(pub));
        String jwt = header.substring("vapid t=".length(), header.indexOf(", k="));
        String[] parts = jwt.split("\\.");
        String claims = new String(Base64.getUrlDecoder().decode(parts[1]), StandardCharsets.UTF_8);
        assertThat(claims).contains("\"aud\":\"https://fcm.googleapis.com\"")
                .contains("\"exp\":" + (1_700_000_000 + 12 * 3600))
                .contains("\"sub\":\"mailto:admin@example.com\"");

        Signature verifier = Signature.getInstance("SHA256withECDSAinP1363Format");
        verifier.initVerify(kp.getPublic());
        verifier.update((parts[0] + "." + parts[1]).getBytes(StandardCharsets.US_ASCII));
        assertThat(verifier.verify(Base64.getUrlDecoder().decode(parts[2]))).isTrue();
    }

    /** Giải mã phía trình duyệt (RFC 8291 §3.4) để kiểm vòng tròn. */
    private static byte[] decrypt(byte[] body, byte[] uaPublic, byte[] uaPrivate, byte[] auth) throws Exception {
        ByteBuffer buf = ByteBuffer.wrap(body);
        byte[] salt = new byte[16];
        buf.get(salt);
        buf.getInt();
        byte[] asPublic = new byte[buf.get()];
        buf.get(asPublic);
        byte[] ciphertext = new byte[buf.remaining()];
        buf.get(ciphertext);

        KeyAgreement ka = KeyAgreement.getInstance("ECDH");
        ka.init(EcKeys.privateKey(uaPrivate));
        ka.doPhase(EcKeys.publicKey(asPublic), true);
        byte[] keyInfo = WebPushCrypto.concat("WebPush: info\0".getBytes(StandardCharsets.US_ASCII), uaPublic, asPublic);
        byte[] ikm = WebPushCrypto.expand(WebPushCrypto.extract(auth, ka.generateSecret()), keyInfo, 32);
        byte[] prk = WebPushCrypto.extract(salt, ikm);
        byte[] cek = WebPushCrypto.expand(prk, "Content-Encoding: aes128gcm\0".getBytes(StandardCharsets.US_ASCII), 16);
        byte[] nonce = WebPushCrypto.expand(prk, "Content-Encoding: nonce\0".getBytes(StandardCharsets.US_ASCII), 12);
        Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
        c.init(Cipher.DECRYPT_MODE, new SecretKeySpec(cek, "AES"), new GCMParameterSpec(128, nonce));
        byte[] padded = c.doFinal(ciphertext);
        int end = padded.length - 1;
        while (padded[end] == 0) end--;
        assertThat(padded[end]).isEqualTo((byte) 0x02);
        return Arrays.copyOf(padded, end);
    }

    private static byte[] b(String s) {
        return EcKeys.b64(s);
    }
}
