/** Mã role (khớp backend RoleCodes). Chỉ dùng khi nghiệp vụ cần đúng vai trò, vd lọc người để gán làm CHT. */
export const ROLES = {
  SYSTEM_ADMIN: 'SYSTEM_ADMIN',
  BUSINESS_ADMIN: 'BUSINESS_ADMIN',
  KSVH_LEAD: 'KSVH_LEAD',
  KSVH_MANAGER: 'KSVH_MANAGER',
  KSVH_INSPECTOR: 'KSVH_INSPECTOR',
  STORE_MANAGER: 'STORE_MANAGER',
  OBM: 'OBM',
  EXECUTIVE: 'EXECUTIVE',
} as const

/** Nhãn hiển thị cho mã role (docs/DOMAIN_SPEC.md §2). Chỉ dùng để HIỂN THỊ; kiểm tra quyền luôn dựa trên permission. */
export const ROLE_LABELS: Record<string, string> = {
  SYSTEM_ADMIN: 'Quản trị hệ thống',
  BUSINESS_ADMIN: 'Quản trị nghiệp vụ',
  KSVH_LEAD: 'Trưởng nhóm KSVH',
  KSVH_MANAGER: 'Quản lý KSVH',
  KSVH_INSPECTOR: 'Chuyên viên KSVH',
  STORE_MANAGER: 'Cửa hàng trưởng',
  OBM: 'OBM',
  EXECUTIVE: 'Ban Giám đốc',
}

export function roleLabel(code: string): string {
  return ROLE_LABELS[code] ?? code
}

/** Vai trò hiện trong lời chào và góc tài khoản: ưu tiên Cửa hàng trưởng, Quản trị hệ thống, rồi vai trò đầu tiên. */
export function primaryRoleLabel(roles: readonly string[] = []): string {
  const code = [ROLES.STORE_MANAGER, ROLES.SYSTEM_ADMIN].find((role) => roles.includes(role)) ?? roles[0]
  return code ? roleLabel(code) : 'Người dùng'
}
