import { CheckCircleFilled, ClockCircleFilled, CloseCircleFilled, MinusCircleFilled, PlayCircleFilled } from '@ant-design/icons'
import { Tag } from 'antd'
import { memo, type ReactNode } from 'react'

export type BadgeTone = 'default' | 'success' | 'processing' | 'warning' | 'danger'

const COLOR: Record<BadgeTone, string> = {
  default: 'default',
  success: 'success',
  processing: 'processing',
  warning: 'warning',
  danger: 'error',
}

const ICON: Record<BadgeTone, ReactNode> = {
  default: <MinusCircleFilled />,
  success: <CheckCircleFilled />,
  processing: <PlayCircleFilled />,
  warning: <ClockCircleFilled />,
  danger: <CloseCircleFilled />,
}

export interface StatusBadgeProps<S extends string> {
  status: S
  /** Bảng trạng thái → nhãn/màu, khai báo MỘT lần trong feature (vd: AUDIT_STATUS_META). */
  meta: Record<S, { label: string; tone: BadgeTone }>
}

/** Nhãn trạng thái: biểu tượng màu theo tông rồi tới chữ thường, không nền (màu ở .status-tag--*). */
function BaseStatusBadge<S extends string>({ status, meta }: StatusBadgeProps<S>) {
  const m = meta[status]
  return (
    <Tag className={`status-tag status-tag--${COLOR[m.tone]}`}>
      <span className="status-tag__icon">{ICON[m.tone]}</span>
      {m.label}
    </Tag>
  )
}

export const StatusBadge = memo(BaseStatusBadge) as typeof BaseStatusBadge
