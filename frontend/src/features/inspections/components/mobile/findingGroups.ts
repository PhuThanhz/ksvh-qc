import type { FindingResponse } from '@/features/inspections/inspection.types'

type Status = FindingResponse['status']

/** Bốn nhóm lỗi của Cửa hàng trưởng, xếp theo việc họ phải làm. */
export type StoreFindingGroup = 'respond' | 'remediate' | 'waiting' | 'done'

export const STORE_FINDING_GROUPS: readonly { key: StoreFindingGroup; label: string; statuses: readonly Status[]; empty: string }[] = [
  { key: 'respond', label: 'Cần phản hồi', statuses: ['OPEN'], empty: 'Không có lỗi nào chờ bạn phản hồi' },
  { key: 'remediate', label: 'Cần khắc phục', statuses: ['CONFIRMED', 'REMEDIATING'], empty: 'Không có lỗi nào cần khắc phục' },
  { key: 'waiting', label: 'Chờ kết quả', statuses: ['APPEALED', 'APPEAL_MEETING', 'PENDING_VERIFICATION'], empty: 'Không có lỗi nào đang chờ kết quả' },
  { key: 'done', label: 'Đã xong', statuses: ['CLOSED', 'DISMISSED'], empty: 'Chưa có lỗi nào xử lý xong' },
]

export function storeGroupOf(status: Status): StoreFindingGroup {
  return STORE_FINDING_GROUPS.find(({ statuses }) => statuses.includes(status))?.key ?? 'done'
}

/** Hạn gần trước, cùng hạn thì mức rủi ro cao trước. */
export function byUrgency(a: FindingResponse, b: FindingResponse): number {
  return (a.deadlineDate ?? '9999').localeCompare(b.deadlineDate ?? '9999')
    || (b.riskLevelCode ?? '').localeCompare(a.riskLevelCode ?? '')
}
