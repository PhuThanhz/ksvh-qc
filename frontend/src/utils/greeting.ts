export type DayPart = 'morning' | 'noon' | 'afternoon' | 'evening'

const GREETING: Record<DayPart, string> = {
  morning: 'Chào buổi sáng',
  noon: 'Chào buổi trưa',
  afternoon: 'Chào buổi chiều',
  evening: 'Chào buổi tối',
}

/** Buổi trong ngày theo giờ trên máy: sáng 4–11h, trưa 11–13h, chiều 13–18h, còn lại là tối. */
export function dayPartOf(hour: number): DayPart {
  if (hour >= 4 && hour < 11) return 'morning'
  if (hour >= 11 && hour < 13) return 'noon'
  if (hour >= 13 && hour < 18) return 'afternoon'
  return 'evening'
}

export function greetingOf(part: DayPart): string {
  return GREETING[part]
}

/** Bỏ phần ghi chú trong ngoặc của họ tên, vd "Nguyễn Văn A (QC)" → "Nguyễn Văn A". */
export function cleanDisplayName(fullName?: string): string {
  if (!fullName) return 'Người dùng'
  return fullName.replace(/\s*\([^)]*\)/g, '').trim() || fullName
}
