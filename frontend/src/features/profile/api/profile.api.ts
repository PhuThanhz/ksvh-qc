import { api } from '@/lib/http'
import type {
  AvatarPresignRequest,
  AvatarPresignResponse,
  AvatarUpdateRequest,
  EmailChangeConfirmRequest,
  EmailChangeRequest,
  EmailChangeResponse,
  PhoneUpdateRequest,
  ProfileResponse,
  RevokeSessionsResponse,
  SessionInfo,
} from '@/features/profile/profile.types'

const PATH = {
  profile: '/account/profile',
  emailRequest: '/account/email/request',
  emailConfirm: '/account/email/confirm',
  phone: '/account/phone',
  avatar: '/account/avatar',
  avatarPresign: '/account/avatar/presign',
  // Nằm dưới /auth để trình duyệt gửi kèm cookie phiên → server nhận ra "thiết bị này".
  sessions: '/auth/sessions',
  revokeOthers: '/auth/sessions/revoke-others',
} as const

const data = <T>(r: { data: T }) => r.data

export const profileApi = {
  get: () => api.get<ProfileResponse>(PATH.profile).then(data),

  requestEmailChange: (body: EmailChangeRequest) => api.post<EmailChangeResponse>(PATH.emailRequest, body).then(data),

  confirmEmailChange: (body: EmailChangeConfirmRequest) => api.post<ProfileResponse>(PATH.emailConfirm, body).then(data),

  updatePhone: (body: PhoneUpdateRequest) => api.put<ProfileResponse>(PATH.phone, body).then(data),

  presignAvatar: (body: AvatarPresignRequest) => api.post<AvatarPresignResponse>(PATH.avatarPresign, body).then(data),

  updateAvatar: (body: AvatarUpdateRequest) => api.put<ProfileResponse>(PATH.avatar, body).then(data),

  removeAvatar: () => api.delete<ProfileResponse>(PATH.avatar).then(data),

  sessions: () => api.get<SessionInfo[]>(PATH.sessions).then(data),

  revokeSession: (id: string) =>
    api.delete<void>(`${PATH.sessions}/${encodeURIComponent(id)}`).then(() => undefined),

  revokeOtherSessions: () => api.post<RevokeSessionsResponse>(PATH.revokeOthers, null).then(data),
}
