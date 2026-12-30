import dayjs from 'dayjs'
import type { FindingResponse } from '@/features/inspections/inspection.types'
import { formatDate } from '@/utils/format-date'

export interface FindingDue {
  label: string
  tone: 'red' | 'orange' | 'gray'
}

/** Hạn xử lý của lỗi còn mở: đỏ khi quá hạn, cam khi còn từ 2 ngày trở xuống. */
export function getFindingDue(f: FindingResponse): FindingDue | null {
  if (!f.deadlineDate || f.status === 'CLOSED' || f.status === 'DISMISSED') return null
  const overdueDays = dayjs().startOf('day').diff(dayjs(f.deadlineDate), 'day')
  if (overdueDays > 0) return { label: `Quá hạn ${overdueDays} ngày`, tone: 'red' }
  return { label: `Hạn ${formatDate(f.deadlineDate)}`, tone: overdueDays >= -2 ? 'orange' : 'gray' }
}
