import { ROLES } from '@/permissions/roles'

/** Ban Giám đốc không dùng Telegram: máy chủ không gửi tin riêng cho vai trò này. */
export function canUseTelegram(user: { roles: readonly string[] } | null): boolean {
  return user !== null && !user.roles.includes(ROLES.EXECUTIVE)
}
