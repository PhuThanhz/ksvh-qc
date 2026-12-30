import { CheckOutlined, EllipsisOutlined, SettingOutlined } from '@ant-design/icons'
import { Dropdown, Spin } from 'antd'
import dayjs from 'dayjs'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { FilterChips } from '@/components/data-entry/FilterChips'
import {
  useNotificationMutations,
  useNotifications,
} from '@/features/notifications/hooks/useNotifications'
import { URGENT_NOTIFICATION_TYPES } from '@/features/notifications/hooks/useNotificationStream'
import { NotificationItem } from '@/features/notifications/components/NotificationItem'
import { NotificationPreferenceModal } from '@/features/notifications/components/NotificationPreferenceModal'
import type { NotificationResponse } from '@/features/notifications/notification.types'

type FilterTab = 'all' | 'unread' | 'urgent'

const EMPTY_TEXT: Record<FilterTab, string> = {
  all: 'Chưa có thông báo nào',
  unread: 'Bạn đã đọc hết thông báo',
  urgent: 'Không có cảnh báo khẩn cấp',
}

export interface NotificationListProps {
  onItemClick?: () => void
  /** Bảng trên điện thoại: chiếm hết chiều ngang, danh sách cao hơn. */
  fullWidth?: boolean
}

function groupByDay(items: readonly NotificationResponse[]) {
  const today = dayjs().startOf('day')
  const yesterday = today.subtract(1, 'day')
  const buckets: { label: string; items: NotificationResponse[] }[] = [
    { label: 'Hôm nay', items: [] },
    { label: 'Hôm qua', items: [] },
    { label: 'Trước đó', items: [] },
  ]
  for (const n of items) {
    const d = dayjs(n.createdAt)
    if (!d.isBefore(today)) buckets[0]!.items.push(n)
    else if (!d.isBefore(yesterday)) buckets[1]!.items.push(n)
    else buckets[2]!.items.push(n)
  }
  return buckets.filter((b) => b.items.length > 0)
}

export function NotificationList({ onItemClick, fullWidth = false }: NotificationListProps) {
  const navigate = useNavigate()
  const [prefOpen, setPrefOpen] = useState(false)
  const [tab, setTab] = useState<FilterTab>('all')
  const { data, isLoading } = useNotifications(0, 40)
  const { markAsRead, markAllAsRead } = useNotificationMutations()

  const notifications = useMemo(() => data?.items ?? [], [data?.items])
  const unreadCount = useMemo(() => notifications.filter((n) => !n.read).length, [notifications])
  const urgentCount = useMemo(
    () => notifications.filter((n) => URGENT_NOTIFICATION_TYPES.has(n.type)).length,
    [notifications],
  )

  const visible = useMemo(() => {
    if (tab === 'unread') return notifications.filter((n) => !n.read)
    if (tab === 'urgent') return notifications.filter((n) => URGENT_NOTIFICATION_TYPES.has(n.type))
    return notifications
  }, [notifications, tab])

  const grouped = useMemo(() => groupByDay(visible), [visible])

  const handleClick = (n: NotificationResponse) => {
    if (!n.read) {
      markAsRead.mutate(n.id)
    }
    onItemClick?.()
    if (n.link) {
      navigate(n.link)
    }
  }

  const filters: { value: FilterTab; label: string; count?: number }[] = [
    { value: 'all', label: 'Tất cả' },
    { value: 'unread', label: 'Chưa đọc', count: unreadCount || undefined },
    ...(urgentCount > 0 ? [{ value: 'urgent' as const, label: 'Khẩn cấp', count: urgentCount }] : []),
  ]

  return (
    <div className={fullWidth ? 'notif-panel notif-panel--full' : 'notif-panel'}>
      <header className="notif-panel__head">
        <h2>Thông báo</h2>
        <Dropdown
          trigger={['click']}
          placement="bottomRight"
          menu={{
            items: [
              { key: 'read-all', icon: <CheckOutlined />, label: 'Đánh dấu đã đọc tất cả', disabled: unreadCount === 0 || markAllAsRead.isPending, onClick: () => markAllAsRead.mutate() },
              { key: 'settings', icon: <SettingOutlined />, label: 'Cài đặt thông báo', onClick: () => setPrefOpen(true) },
            ],
          }}
        >
          <button type="button" className="notif-panel__more" aria-label="Tuỳ chọn thông báo">
            <EllipsisOutlined aria-hidden="true" />
          </button>
        </Dropdown>
      </header>
      <div className="notif-panel__filter">
        <FilterChips label="Lọc thông báo" value={tab} options={filters} onChange={setTab} />
      </div>

      <div className="notif-panel__list">
        {isLoading ? (
          <div className="notif-panel__empty"><Spin size="small" /></div>
        ) : grouped.length === 0 ? (
          <p className="notif-panel__empty">{EMPTY_TEXT[tab]}</p>
        ) : (
          grouped.map((group) => (
            <section key={group.label} className="notif-group">
              <h3 className="notif-group__label">{group.label}</h3>
              {group.items.map((n) => (
                <NotificationItem key={n.id} notification={n} onClick={handleClick} />
              ))}
            </section>
          ))
        )}
      </div>
      {prefOpen && <NotificationPreferenceModal open={prefOpen} onClose={() => setPrefOpen(false)} />}
    </div>
  )
}
