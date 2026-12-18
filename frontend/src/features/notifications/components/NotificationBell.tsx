import { BellOutlined } from '@ant-design/icons'
import { Button, Drawer, Popover } from 'antd'
import { useState } from 'react'
import { CountBadge } from '@/components/data-display/CountBadge'
import { useIsMobile } from '@/hooks/useIsMobile'
import { useUnreadCount } from '@/features/notifications/hooks/useNotifications'
import { useNotificationStream } from '@/features/notifications/hooks/useNotificationStream'
import { NotificationList } from '@/features/notifications/components/NotificationList'

export interface NotificationBellProps {
  /** Kiểu nút chuông cho thanh đầu nền sáng (biểu tượng tối, không viền). */
  isMobile?: boolean
  /** Điều khiển đóng/mở từ bên ngoài (vd. nút Thông báo trên thanh tab dưới). */
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export function NotificationBell({ isMobile, open: controlledOpen, onOpenChange }: NotificationBellProps) {
  const [innerOpen, setInnerOpen] = useState(false)
  const open = controlledOpen ?? innerOpen
  const setOpen = (next: boolean) => {
    setInnerOpen(next)
    onOpenChange?.(next)
  }
  // Điện thoại: luôn mở dạng bảng trượt từ dưới lên (popover bị tràn khỏi màn hình hẹp).
  const isPhone = useIsMobile()
  const isLive = useNotificationStream()
  const { data } = useUnreadCount()
  const unreadCount = data?.unreadCount ?? 0

  const bellButton = (
    <CountBadge count={unreadCount}>
      <Button
        type="text"
        shape="circle"
        className={isMobile ? undefined : 'topbar-bell'}
        icon={
          <BellOutlined
            style={{
              fontSize: isMobile ? 18 : 17,
              color: isMobile ? 'var(--app-text, #1f1f1f)' : 'inherit',
            }}
          />
        }
        onClick={() => setOpen(!open)}
        aria-label="Thông báo"
        style={
          isMobile
            ? { width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'transparent', border: 'none' }
            : undefined
        }
      />
    </CountBadge>
  )

  if (isPhone) {
    return (
      <>
        {bellButton}
        <Drawer
          placement="bottom"
          open={open}
          onClose={() => setOpen(false)}
          closable={false}
          destroyOnHidden
          rootClassName="notif-sheet"
          styles={{ wrapper: { height: 'auto', maxHeight: 'calc(80vh / var(--app-zoom, 1))' }, body: { padding: 0 } }}
        >
          <div className="notif-sheet__handle" aria-hidden />
          {open ? <NotificationList fullWidth isLive={isLive} onItemClick={() => setOpen(false)} /> : null}
        </Drawer>
      </>
    )
  }

  return (
    <Popover
      content={open ? <NotificationList isLive={isLive} onItemClick={() => setOpen(false)} /> : null}
      trigger="click"
      open={open}
      onOpenChange={setOpen}
      placement="bottomRight"
      styles={{ container: { padding: 0 } }}
    >
      {bellButton}
    </Popover>
  )
}
