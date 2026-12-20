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
  useNotificationStream()
  const { data } = useUnreadCount()
  const unreadCount = data?.unreadCount ?? 0

  const bellButton = (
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
      // Máy tính: Popover tự lo việc đóng/mở.
      onClick={isPhone ? () => setOpen(!open) : undefined}
      aria-label="Thông báo"
      style={
        isMobile
          ? { width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'transparent', border: 'none' }
          : undefined
      }
    />
  )

  if (isPhone) {
    return (
      <>
        <CountBadge count={unreadCount}>{bellButton}</CountBadge>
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
          {open ? <NotificationList fullWidth onItemClick={() => setOpen(false)} /> : null}
        </Drawer>
      </>
    )
  }

  // Popover phải bọc thẳng nút: CountBadge không chuyển ref nên nếu nằm giữa, bảng mất điểm neo và văng khỏi màn hình.
  return (
    <CountBadge count={unreadCount}>
      <Popover
        content={<NotificationList onItemClick={() => setOpen(false)} />}
        destroyOnHidden
        trigger="click"
        open={open}
        onOpenChange={setOpen}
        placement="bottomRight"
        arrow={false}
        styles={{ container: { padding: 0, borderRadius: 18, overflow: 'hidden' } }}
      >
        {bellButton}
      </Popover>
    </CountBadge>
  )
}
