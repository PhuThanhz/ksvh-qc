package vn.ksvh.qc.auth.dto;

/**
 * Phản hồi giống nhau dù tài khoản có tồn tại / có email hay không (không cho dò tài khoản).
 * resendAfterSeconds: thời gian chờ trước khi được gửi lại mã; codeTtlMinutes: thời hạn của mã.
 */
public record ForgotPasswordResponse(int resendAfterSeconds, int codeTtlMinutes) {
}
