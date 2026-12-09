import { api } from '@/lib/http'
import type {
  ChangePasswordRequest,
  ForgotPasswordRequest,
  ForgotPasswordResponse,
  LoginRequest,
  ResetPasswordRequest,
  SessionResponse,
  SessionUser,
} from '@/types/api.generated'

const PATH = {
  login: '/auth/login',
  refresh: '/auth/refresh',
  logout: '/auth/logout',
  me: '/auth/me',
  changePassword: '/auth/change-password',
  forgotPassword: '/auth/forgot-password',
  resetPassword: '/auth/reset-password',
} as const

export const authApi = {
  login: (body: LoginRequest) => api.post<SessionResponse>(PATH.login, body).then((r) => r.data),
  /** Cookie refresh token (HttpOnly) tự đi kèm; không có body. */
  refresh: () => api.post<SessionResponse>(PATH.refresh).then((r) => r.data),
  logout: () => api.post<void>(PATH.logout).then(() => undefined),
  me: () => api.get<SessionUser>(PATH.me).then((r) => r.data),
  /** Trả phiên mới (access token + cookie refresh mới); các phiên cũ bị thu hồi. */
  changePassword: (body: ChangePasswordRequest) =>
    api.post<SessionResponse>(PATH.changePassword, body).then((r) => r.data),
  /** Gửi mã 6 số tới email của tài khoản (nếu có). Phản hồi luôn giống nhau. */
  forgotPassword: (body: ForgotPasswordRequest) =>
    api.post<ForgotPasswordResponse>(PATH.forgotPassword, body).then((r) => r.data),
  resetPassword: (body: ResetPasswordRequest) => api.post<void>(PATH.resetPassword, body).then(() => undefined),
}
