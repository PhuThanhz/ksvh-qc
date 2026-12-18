import { CheckOutlined, SettingOutlined } from '@ant-design/icons'
import { Button, Empty, Flex, Spin, Tooltip, Typography } from 'antd'
import dayjs from 'dayjs'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import {
  useNotificationMutations,
  useNotifications,
} from '@/features/notifications/hooks/useNotifications'
import { URGENT_NOTIFICATION_TYPES } from '@/features/notifications/hooks/useNotificationStream'
import { NotificationItem } from '@/features/notifications/components/NotificationItem'
import { NotificationPreferenceModal } from '@/features/notifications/components/NotificationPreferenceModal'
import type { NotificationResponse } from '@/features/notifications/notification.types'

const { Text } = Typography

type FilterTab = 'all' | 'unread' | 'urgent'

export interface NotificationListProps {
  onItemClick?: () => void
  /** Bảng trên điện thoại: chiếm hết chiều ngang, danh sách cao hơn. */
  fullWidth?: boolean
  /** Đang kết nối kênh SSE real-time. */
  isLive?: boolean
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

export function NotificationList({ onItemClick, fullWidth = false, isLive = false }: NotificationListProps) {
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

  return (
    <div style={{ width: fullWidth ? '100%' : 390, maxWidth: '100%' }}>
      <Flex
        justify="space-between"
        align="center"
        style={{
          padding: '12px 14px 10px',
          borderBottom: '0.5px solid var(--app-border, rgba(0, 0, 0, 0.06))',
        }}
      >
        <Flex align="center" gap={8}>
          <Text strong style={{ fontSize: fullWidth ? 17 : 15, letterSpacing: '-0.01em' }}>
            Thông báo
          </Text>
          {isLive && (
            <span className="notif-live-pill" title="Đang kết nối nhận thông báo trực tiếp">
              <span className="notif-live-pill__dot" /> Trực tiếp
            </span>
          )}
          <Tooltip title="Cài đặt kênh nhận thông báo (thiết bị / Email)">
            <Button
              type="text"
              size="small"
              icon={<SettingOutlined style={{ fontSize: 13.5, color: '#6e6e73' }} />}
              onClick={() => setPrefOpen(true)}
            />
          </Tooltip>
        </Flex>
        {unreadCount > 0 && (
          <Button
            type="link"
            size="small"
            icon={<CheckOutlined />}
            loading={markAllAsRead.isPending}
            onClick={() => markAllAsRead.mutate()}
            style={{ padding: 0, fontSize: 12.5, fontWeight: 500 }}
          >
            Đọc tất cả
          </Button>
        )}
      </Flex>

      <div className="notif-tabs" role="tablist" aria-label="Lọc thông báo">
        {(
          [
            { key: 'all', label: 'Tất cả', count: notifications.length },
            { key: 'unread', label: 'Chưa đọc', count: unreadCount },
            { key: 'urgent', label: 'Khẩn cấp', count: urgentCount, danger: true },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            className={`notif-tabs__btn${tab === t.key ? ' is-active' : ''}`}
            onClick={() => setTab(t.key)}
          >
            <span>{t.label}</span>
            {t.count > 0 && (
              <span className={`notif-tabs__badge${'danger' in t && t.danger ? ' notif-tabs__badge--danger' : ''}`}>
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      <div
        style={{
          maxHeight: fullWidth ? 'calc(80vh - 140px)' : 430,
          overflowY: 'auto',
          padding: '4px 6px 8px',
        }}
      >
        {isLoading ? (
          <Flex justify="center" align="center" style={{ padding: 32 }}>
            <Spin size="small" />
          </Flex>
        ) : grouped.length === 0 ? (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={
              tab === 'unread'
                ? 'Bạn đã đọc hết thông báo'
                : tab === 'urgent'
                  ? 'Không có cảnh báo khẩn cấp'
                  : 'Không có thông báo nào'
            }
            style={{ margin: '28px 0' }}
          />
        ) : (
          grouped.map((group) => (
            <div key={group.label} className="notif-group">
              <div className="notif-group__label">{group.label}</div>
              {group.items.map((n) => (
                <NotificationItem key={n.id} notification={n} onClick={handleClick} />
              ))}
            </div>
          ))
        )}
      </div>
      {prefOpen && <NotificationPreferenceModal open={prefOpen} onClose={() => setPrefOpen(false)} />}
    </div>
  )
}
