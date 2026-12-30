/** Khớp giới hạn mặc định của máy chủ (app.inspection.max-appeal-reviewers); máy chủ vẫn kiểm tra lại. */
export const MAX_REVIEWERS = 5

const ROLE_LABELS: [code: string, label: string][] = [
  ['KSVH_MANAGER', 'Quản lý KSVH'],
  ['KSVH_LEAD', 'Trưởng nhóm KSVH'],
  ['KSVH_INSPECTOR', 'Chuyên viên KSVH'],
  ['OBM', 'Quản lý vận hành (OBM)'],
]

export function reviewerRoleLabel(roles: string[]): string {
  return ROLE_LABELS.find(([code]) => roles.includes(code))?.[1] ?? 'Người thẩm định'
}
