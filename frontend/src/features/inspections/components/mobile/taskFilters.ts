import type { InspectionResponse } from '@/features/inspections/inspection.types'
import { dueInfo } from './taskDue'

/** Bộ lọc tab Việc chấm: mỗi mục đúng một nghĩa, khớp nhãn trạng thái trên thẻ phiếu. */
export type TaskFilter = 'all' | 'assigned' | 'in_progress' | 'awaiting' | 'completed' | 'has_findings' | 'overdue'

export interface TaskFilterOption {
  key: TaskFilter
  label: string
  /** Màu chấm nhỏ trước nhãn (null = không có chấm). */
  dot: string | null
}

export const TASK_FILTER_OPTIONS: readonly TaskFilterOption[] = [
  { key: 'all', label: 'Tất cả', dot: null },
  { key: 'assigned', label: 'Chưa chấm', dot: '#0b4fd8' },
  { key: 'in_progress', label: 'Đang chấm', dot: '#f59e0b' },
  { key: 'awaiting', label: 'Đã nộp', dot: '#6366f1' },
  { key: 'completed', label: 'Hoàn thành', dot: '#10b981' },
  { key: 'has_findings', label: 'Có lỗi', dot: '#dc2626' },
  { key: 'overdue', label: 'Quá hạn', dot: '#dc2626' },
]

const isActive = (i: InspectionResponse) => i.status === 'ASSIGNED' || i.status === 'IN_PROGRESS'
const isOverdue = (i: InspectionResponse) => isActive(i) && dueInfo(i.dueDate).tone === 'overdue'

export function matchesFilter(i: InspectionResponse, filter: TaskFilter): boolean {
  switch (filter) {
    case 'assigned':
      return i.status === 'ASSIGNED'
    case 'in_progress':
      return i.status === 'IN_PROGRESS'
    case 'awaiting':
      return i.status === 'SUBMITTED' || i.status === 'AWAITING_ACK'
    case 'completed':
      return i.status === 'COMPLETED'
    case 'has_findings':
      return i.failedCriteria > 0
    case 'overdue':
      return isOverdue(i)
    default:
      return true
  }
}

/** Thứ tự ưu tiên hiển thị: quá hạn → đang chấm dở → chưa chấm → chờ xác nhận → hoàn thành → huỷ. */
function priority(i: InspectionResponse): number {
  if (isOverdue(i)) return 0
  const order: Record<InspectionResponse['status'], number> = {
    IN_PROGRESS: 1,
    ASSIGNED: 2,
    SUBMITTED: 3,
    AWAITING_ACK: 3,
    COMPLETED: 4,
    CANCELLED: 5,
  }
  return order[i.status]
}

export function sortByPriority(items: InspectionResponse[]): InspectionResponse[] {
  return [...items].sort((a, b) => {
    const p = priority(a) - priority(b)
    if (p !== 0) return p
    // Cùng nhóm: hạn gần trước; không có hạn xếp sau.
    const da = a.dueDate ? new Date(a.dueDate).getTime() : Number.MAX_SAFE_INTEGER
    const db = b.dueDate ? new Date(b.dueDate).getTime() : Number.MAX_SAFE_INTEGER
    return da - db
  })
}
