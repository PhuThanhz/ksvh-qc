import { formatDateTime } from '@/utils/format-date'

/** "Vừa xong", "5 phút trước", "3 giờ trước", quá 1 ngày thì hiện ngày giờ. */
export function relativeTime(iso: string, now: number = Date.now()): string {
  const diff = Math.max(0, now - new Date(iso).getTime())
  const minutes = Math.floor(diff / 60_000)
  if (minutes < 1) return 'Vừa xong'
  if (minutes < 60) return `${minutes} phút trước`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} giờ trước`
  return formatDateTime(iso)
}
