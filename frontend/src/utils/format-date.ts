import dayjs from 'dayjs'

/** Backend trả thời gian ISO-8601 UTC; hiển thị theo giờ máy người dùng. */
export function formatDateTime(value: string | null | undefined): string {
  return value ? dayjs(value).format('DD/MM/YYYY HH:mm') : '—'
}

/** "2026-11" → "11/2026". */
export function formatMonth(value: string): string {
  const [y, m] = value.split('-')
  return m && y ? `${m}/${y}` : value
}

/** Nhãn tháng ngắn cho trục biểu đồ: "2026-07" → "07/26". */
export function formatMonthShort(value: string): string {
  const [y, m] = value.split('-')
  return m && y ? `${m}/${y.slice(-2)}` : value
}

export function formatDate(value: string | null | undefined): string {
  return value ? dayjs(value).format('DD/MM/YYYY') : '—'
}
