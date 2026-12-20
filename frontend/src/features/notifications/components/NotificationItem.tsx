import {
  AlertOutlined,
  AuditOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  FileTextOutlined,
  TeamOutlined,
} from '@ant-design/icons'
import { useState, type ReactNode } from 'react'
import { formatDate } from '@/utils/format-date'
import type {
  NotificationResponse,
  NotificationType,
} from '@/features/notifications/notification.types'

/** Thời gian ngắn kiểu mạng xã hội: "5 phút", "2 giờ", "3 ngày"; quá một tuần thì ghi ngày. */
function formatRelativeTime(dateStr: string): string {
  const mins = Math.floor((Date.now() - new Date(dateStr).getTime()) / 60_000)
  if (mins < 1) return 'Vừa xong'
  if (mins < 60) return `${mins} phút`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours} giờ`
  const days = Math.floor(hours / 24)
  return days < 7 ? `${days} ngày` : formatDate(dateStr)
}

type IconTone = 'green' | 'red' | 'orange' | 'purple' | 'blue'

function getIcon(type: NotificationType): { icon: ReactNode; tone: IconTone } {
  switch (type) {
    case 'PLAN_APPROVED':
    case 'FINDING_VERIFIED':
    case 'FINDING_APPEAL_CONCLUDED':
      return { icon: <CheckCircleOutlined />, tone: 'green' }
    case 'PLAN_REJECTED':
    case 'FINDING_M4_ALERT':
    case 'FINDING_OVERDUE':
      return { icon: <AlertOutlined />, tone: 'red' }
    case 'FINDING_RESPONSE_REMINDER':
    case 'FINDING_REMINDER_DUE':
    case 'DAILY_SCHEDULE_REMINDER':
      return { icon: <ClockCircleOutlined />, tone: 'orange' }
    case 'FINDING_APPEALED':
    case 'APPEAL_MEETING_REQUIRED':
      return { icon: <TeamOutlined />, tone: 'purple' }
    case 'INSPECTION_ASSIGNED':
      return { icon: <AuditOutlined />, tone: 'blue' }
    default:
      return { icon: <FileTextOutlined />, tone: 'blue' }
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
  const { icon, tone } = getIcon(notification.type)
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
      <span className={`notif-item__icon notif-item__icon--${tone}`} aria-hidden="true">
        {icon}
      </span>
      <div className="notif-item__main">
        <div className="notif-item__title">{notification.title}</div>
        {!expanded ? (
          <div className="notif-item__body">{shown[0]}</div>
        ) : (
          <ul className="notif-item__lines">
            {shown.map((line, idx) => (
              <li key={idx}>{line}</li>
            ))}
          </ul>
        )}
        <div className="notif-item__time">{formatRelativeTime(notification.createdAt)}</div>
        {hasGroup && (
          <button
            type="button"
            className="notif-item__more"
            onClick={(e) => {
              e.stopPropagation()
              setExpanded((prev) => !prev)
            }}
          >
            {expanded ? 'Thu gọn' : `Xem thêm ${hidden} thông báo cùng loại`}
          </button>
        )}
      </div>
      {isUnread && <span className="notif-item__unread" aria-hidden="true" />}
    </div>
  )
}
