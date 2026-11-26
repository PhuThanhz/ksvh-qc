import type dayjs from 'dayjs'

export type PlanKind = 'PERIODIC' | 'SURPRISE'

export interface PlanInfoValues {
  inspectionKind: PlanKind
  /** Kỳ kế hoạch (tháng/năm): gửi lên server là ngày 1 của tháng (startDate). */
  period: dayjs.Dayjs
  title: string
  /** Hạn hoàn thành: mọi phiếu chấm phải xong trước ngày này. */
  deadline: dayjs.Dayjs
  notes?: string
}

export const defaultPlanTitle = (kind: PlanKind, month: dayjs.Dayjs) =>
  `${kind === 'SURPRISE' ? 'Kiểm tra đột xuất' : 'Kiểm tra định kỳ'} tháng ${month.format('MM/YYYY')}`
