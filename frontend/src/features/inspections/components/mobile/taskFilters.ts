import dayjs from 'dayjs'
import type { InspectionResponse } from '@/features/inspections/inspection.types'
import { foldSearchText, matchesSearch } from '@/utils/search-text'
import { dueInfo } from './taskDue'

/** Bộ lọc tab Việc chấm: mỗi mục đúng một nghĩa, khớp nhãn trạng thái trên thẻ phiếu. */
export type TaskFilter = 'all' | 'receive' | 'accepted' | 'assigned' | 'in_progress' | 'awaiting' | 'completed' | 'has_findings' | 'overdue'

export interface TaskFilterOption {
  key: TaskFilter
  label: string
}

export const TASK_FILTER_OPTIONS: readonly TaskFilterOption[] = [
  { key: 'all', label: 'Tất cả' },
  { key: 'receive', label: 'Nhận việc' },
  { key: 'accepted', label: 'Đã nhận' },
  { key: 'assigned', label: 'Chưa chấm' },
  { key: 'in_progress', label: 'Đang chấm' },
  { key: 'awaiting', label: 'Đã nộp' },
  { key: 'completed', label: 'Hoàn thành' },
  { key: 'has_findings', label: 'Có lỗi' },
  { key: 'overdue', label: 'Quá hạn' },
]

export const TASK_KIND_OPTIONS = [
  { value: 'PERIODIC', label: 'Định kỳ' }, { value: 'SURPRISE', label: 'Đột xuất' }, { value: 'VERIFICATION', label: 'Khắc phục' },
]
export const TASK_MODE_OPTIONS = [
  { value: 'ON_SITE', label: 'Tại nhà hàng' }, { value: 'REMOTE', label: 'Từ xa' },
]
export const TASK_DUE_OPTIONS = [
  { value: 'today', label: 'Đến hạn hôm nay' }, { value: 'soon', label: 'Trong 3 ngày tới' },
  { value: 'overdue', label: 'Quá hạn' }, { value: 'none', label: 'Chưa có hạn' },
]

export interface TaskDetails {
  kind: string
  mode: string
  due: string
  restaurant: string
  month: string
}

export const EMPTY_TASK_DETAILS: TaskDetails = { kind: '', mode: '', due: '', restaurant: '', month: '' }

export function taskMonth(i: InspectionResponse): string {
  return dayjs(i.submittedAt ?? i.createdAt).format('YYYY-MM')
}

export function filterTaskDetails(items: InspectionResponse[], details: TaskDetails, keyword: string) {
  const query = foldSearchText(keyword)
  return items.filter((i) => {
    if (details.kind && i.inspectionType !== details.kind) return false
    if (details.mode && i.inspectionMode !== details.mode) return false
    if (details.restaurant && String(i.restaurantId) !== details.restaurant) return false
    if (details.month && taskMonth(i) !== details.month) return false
    if (details.due) {
      if (!isActive(i)) return false
      const due = dueInfo(i.dueDate)
      if (details.due === 'soon' ? due.daysLeft == null || due.daysLeft < 1 || due.daysLeft > 3 : due.tone !== details.due) return false
    }
    return matchesSearch(query, i.code, i.restaurantName, i.templateName, i.inspectorName, ...i.topicNames)
  })
}

export const isAwaitingAcceptance = (i: InspectionResponse) => i.status === 'ASSIGNED' && !i.acceptedAt
const isActive = (i: InspectionResponse) => i.status === 'ASSIGNED' || i.status === 'IN_PROGRESS'
const isOverdue = (i: InspectionResponse) => isActive(i) && dueInfo(i.dueDate).tone === 'overdue'

export function matchesFilter(i: InspectionResponse, filter: TaskFilter): boolean {
  switch (filter) {
    case 'receive':
      return isAwaitingAcceptance(i)
    case 'accepted':
      return i.status === 'ASSIGNED' && Boolean(i.acceptedAt)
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
