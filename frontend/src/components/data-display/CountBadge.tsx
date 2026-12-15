import type { ReactNode } from 'react'

const MAX_COUNT = 99

export interface CountBadgeProps {
  /** Bỏ trống hoặc 0 = không hiện. */
  count?: number
  max?: number
  /** Có nội dung bên trong (nút…): số nằm ở góc trên bên phải của nội dung đó. */
  children?: ReactNode
}

/** Số đếm màu đỏ, một kiểu duy nhất cho tab, nút và chuông (xem .count-badge). */
export function CountBadge({ count = 0, max = MAX_COUNT, children }: CountBadgeProps) {
  const badge = count > 0 ? <span className="count-badge">{count > max ? `${max}+` : count}</span> : null
  if (!children) return badge
  return (
    <span className="count-badge-anchor">
      {children}
      {badge}
    </span>
  )
}
