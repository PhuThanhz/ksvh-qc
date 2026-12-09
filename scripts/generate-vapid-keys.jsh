// Sinh cặp khoá VAPID (P-256) cho thông báo đẩy Web Push. Chạy: jshell scripts/generate-vapid-keys.jsh
// Đặt kết quả vào biến môi trường của máy chủ (KHÔNG commit khoá riêng của môi trường thật):
//   APP_PUSH_VAPID_PUBLIC_KEY, APP_PUSH_VAPID_PRIVATE_KEY, APP_PUSH_VAPID_SUBJECT=mailto:<email quản trị>
// Đổi khoá sẽ làm mọi thiết bị đã đăng ký mất hiệu lực (người dùng phải bật lại thông báo).
import java.security.*;
import java.security.interfaces.*;
import java.security.spec.*;
import java.math.BigInteger;
import java.util.Base64;

byte[] fixed32(BigInteger v) {
    byte[] raw = v.toByteArray();
    byte[] out = new byte[32];
    int start = Math.max(0, raw.length - 32);
    System.arraycopy(raw, start, out, 32 - (raw.length - start), raw.length - start);
    return out;
}

var gen = KeyPairGenerator.getInstance("EC");
gen.initialize(new ECGenParameterSpec("secp256r1"));
var kp = gen.generateKeyPair();
var pub = (ECPublicKey) kp.getPublic();
var priv = (ECPrivateKey) kp.getPrivate();
byte[] point = new byte[65];
point[0] = 0x04;
System.arraycopy(fixed32(pub.getW().getAffineX()), 0, point, 1, 32);
System.arraycopy(fixed32(pub.getW().getAffineY()), 0, point, 33, 32);
var enc = Base64.getUrlEncoder().withoutPadding();
System.out.println("APP_PUSH_VAPID_PUBLIC_KEY=" + enc.encodeToString(point));
System.out.println("APP_PUSH_VAPID_PRIVATE_KEY=" + enc.encodeToString(fixed32(priv.getS())));
/exit
