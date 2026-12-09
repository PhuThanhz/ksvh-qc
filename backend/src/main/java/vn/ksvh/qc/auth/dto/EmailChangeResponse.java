package vn.ksvh.qc.auth.dto;

/** Đã gửi mã tới {@code email}; được gửi lại sau {@code resendAfterSeconds} giây; mã hết hạn sau {@code codeTtlMinutes} phút. */
public record EmailChangeResponse(String email, int resendAfterSeconds, int codeTtlMinutes) {
}
