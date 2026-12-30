package vn.ksvh.qc.auth.dto;

import vn.ksvh.qc.media.api.AvatarApi;

import java.time.Instant;

/** Client PUT ảnh lên uploadUrl (kèm Content-Type), rồi gửi objectKey cho PUT /account/avatar. */
public record AvatarPresignResponse(String uploadUrl, String objectKey, Instant expiresAt) {

    public static AvatarPresignResponse from(AvatarApi.AvatarUpload u) {
        return new AvatarPresignResponse(u.uploadUrl(), u.objectKey(), u.expiresAt());
    }
}
