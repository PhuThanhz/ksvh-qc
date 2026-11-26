import dayjs from 'dayjs'

export type DueTone = 'overdue' | 'today' | 'soon' | 'normal' | 'none'

export interface DueInfo {
  tone: DueTone
  /** Nhãn ngắn: "Quá hạn 2 ngày", "Hôm nay", "Còn 3 ngày". */
  label: string
  /** Số ngày còn lại (âm = đã quá hạn); null khi không có hạn. */
  daysLeft: number | null
}

/** Số ngày trở xuống coi là "sắp đến hạn". */
const SOON_DAYS = 2

/** Tính trạng thái hạn chấm so với hôm nay (theo giờ máy người dùng). Server đã quyết định hạn, đây chỉ là hiển thị. */
export function dueInfo(dueDate: string | null | undefined): DueInfo {
  if (!dueDate) return { tone: 'none', label: 'Chưa có hạn', daysLeft: null }
  const days = dayjs(dueDate).startOf('day').diff(dayjs().startOf('day'), 'day')
  if (days < 0) return { tone: 'overdue', label: `Quá hạn ${-days} ngày`, daysLeft: days }
  if (days === 0) return { tone: 'today', label: 'Hạn hôm nay', daysLeft: days }
  return { tone: days <= SOON_DAYS ? 'soon' : 'normal', label: `Còn ${days} ngày`, daysLeft: days }
}

export const DUE_TONE_STYLE: Record<DueTone, { color: string; background: string }> = {
  overdue: { color: 'var(--app-danger)', background: 'var(--app-danger-bg)' },
  today: { color: 'var(--app-warning)', background: 'var(--app-warning-bg)' },
  soon: { color: 'var(--app-warning)', background: 'var(--app-warning-bg)' },
  normal: { color: 'var(--app-text-secondary)', background: 'var(--app-surface-sunken)' },
  none: { color: 'var(--app-text-muted)', background: 'var(--app-surface-sunken)' },
}
