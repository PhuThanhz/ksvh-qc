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
