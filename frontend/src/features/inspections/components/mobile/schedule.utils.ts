import type { MyScheduleItem } from '@/features/inspections/inspection.types'

/** Phân loại màu một mục lịch công tác: đã xong / đang làm / dự kiến. */
export function getScheduleItemTone(it: MyScheduleItem): 'done' | 'active' | 'pending' {
  if (
    it.inspectionStatus === 'COMPLETED' ||
    it.inspectionStatus === 'SUBMITTED' ||
    it.inspectionStatus === 'AWAITING_ACK'
  ) {
    return 'done'
  }
  if (it.inspectionStatus === 'IN_PROGRESS' || it.planStatus === 'PENDING_APPROVAL') {
    return 'active'
  }
  return 'pending'
}

export interface ScheduleKindMeta {
  short: string
  label: string
  tone: 'periodic' | 'surprise' | 'verification'
}

/** Nhãn ngắn & màu phân biệt loại kiểm tra: Định kỳ / Đột xuất / Khắc phục. */
export function getScheduleKindMeta(type: MyScheduleItem['inspectionType']): ScheduleKindMeta {
  if (type === 'SURPRISE') return { short: 'ĐX', label: 'Đột xuất', tone: 'surprise' }
  if (type === 'VERIFICATION') return { short: 'KP', label: 'Khắc phục', tone: 'verification' }
  return { short: 'ĐK', label: 'Định kỳ', tone: 'periodic' }
}

/** Đã qua ngày hẹn mà chuyên viên chưa nộp phiếu. Kế hoạch còn chờ duyệt thì chưa chấm được nên không tính. */
export function isScheduleItemLate(item: MyScheduleItem, today: string): boolean {
  if (item.date >= today || item.planStatus === 'PENDING_APPROVAL') return false
  return !item.inspectionStatus || item.inspectionStatus === 'ASSIGNED' || item.inspectionStatus === 'IN_PROGRESS'
}
