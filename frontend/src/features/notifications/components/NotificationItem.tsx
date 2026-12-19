import {
  AlertOutlined,
  AuditOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  FileTextOutlined,
  TeamOutlined,
} from '@ant-design/icons'
import { useState, type ReactNode } from 'react'
import type {
  NotificationResponse,
  NotificationType,
} from '@/features/notifications/notification.types'

function formatRelativeTime(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60_000)
  if (mins < 1) return 'Vừa xong'
  if (mins < 60) return `${mins} phút trước`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours} giờ trước`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days} ngày trước`
  return new Date(dateStr).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

function getIconAndColor(type: NotificationType): { icon: ReactNode; color: string } {
  switch (type) {
    case 'PLAN_APPROVED':
    case 'FINDING_VERIFIED':
    case 'FINDING_APPEAL_CONCLUDED':
      return { icon: <CheckCircleOutlined />, color: '#52c41a' }
    case 'PLAN_REJECTED':
    case 'FINDING_M4_ALERT':
    case 'FINDING_OVERDUE':
      return { icon: <AlertOutlined />, color: '#ff4d4f' }
    case 'FINDING_REMINDER_DUE':
    case 'DAILY_SCHEDULE_REMINDER':
      return { icon: <ClockCircleOutlined />, color: '#fa8c16' }
    case 'FINDING_APPEALED':
    case 'APPEAL_MEETING_REQUIRED':
      return { icon: <TeamOutlined />, color: '#faad14' }
    case 'INSPECTION_ASSIGNED':
      return { icon: <AuditOutlined />, color: '#722ed1' }
    case 'INSPECTION_SUBMITTED':
    case 'REMEDIATION_SUBMITTED':
      return { icon: <FileTextOutlined />, color: '#1677ff' }
    default:
      return { icon: <FileTextOutlined />, color: 'var(--app-accent, #1677ff)' }
  }
}

export interface NotificationItemProps {
  notification: NotificationResponse
  onClick: (n: NotificationResponse) => void
}

/** Thông báo gộp (cùng loại trong 1 giờ) nối bằng xuống dòng "• " → tách thành từng dòng. */
function splitBody(body: string | null | undefined): string[] {
  return (body ?? '')
    .split('\n')
    .map((line) => line.replace(/^•\s*/, '').trim())
    .filter(Boolean)
}

export function NotificationItem({ notification, onClick }: NotificationItemProps) {
  const [expanded, setExpanded] = useState(false)
  const { icon, color } = getIconAndColor(notification.type)
  const isUnread = !notification.read
  const lines = splitBody(notification.body)
  const hasGroup = lines.length > 1
  const shown = expanded ? lines : lines.slice(0, 1)
  const hidden = lines.length - 1

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={isUnread ? `Chưa đọc: ${notification.title}` : undefined}
      className={isUnread ? 'notif-item notif-item--unread' : 'notif-item'}
      onClick={() => onClick(notification)}
      onKeyDown={(e) => e.key === 'Enter' && onClick(notification)}
    >
      <span className="notif-item__icon" style={{ color, background: `color-mix(in srgb, ${color} 12%, transparent)` }}>
        {icon}
      </span>
      <div className="notif-item__main">
        <div className="notif-item__head">
          <span className="notif-item__title">{notification.title}</span>
          <span className="notif-item__time">{formatRelativeTime(notification.createdAt)}</span>
        </div>
        {!expanded ? (
          <div className="notif-item__body">{shown[0]}</div>
        ) : (
          <ul className="notif-item__lines">
            {shown.map((line, idx) => (
              <li key={idx}>{line}</li>
            ))}
          </ul>
        )}
        {hasGroup && (
          <button
            type="button"
            className="notif-item__more"
            onClick={(e) => {
              e.stopPropagation()
              setExpanded((prev) => !prev)
            }}
          >
            {expanded ? 'Thu gọn' : `+${hidden} thông báo cùng loại`}
          </button>
        )}
      </div>
    </div>
  )
}
