import { Flex } from 'antd'
import { memo } from 'react'
import { SidebarToggleButton } from '@/components/layout/SidebarToggleButton'
import { TopbarGreeting } from '@/components/layout/TopbarGreeting'
import { NotificationBell } from '@/features/notifications'

export interface AppHeaderProps {
  fullName?: string
  collapsed?: boolean
  onToggleSidebar?: () => void
}

/** Thanh trên cùng: nút thu gọn sidebar (trái), lời chào kèm ngày và chuông thông báo (phải). Tên trang hiện ở tiêu đề trang. */
export const AppHeader = memo(function AppHeader({ fullName, collapsed, onToggleSidebar }: AppHeaderProps) {
  return (
    <Flex align="center" justify="space-between" gap={10} style={{ height: '100%', width: '100%' }}>
      <Flex align="center">
        {onToggleSidebar && <SidebarToggleButton collapsed={collapsed} onClick={onToggleSidebar} />}
      </Flex>

      <Flex align="center" gap={10} style={{ minWidth: 0 }}>
        <TopbarGreeting fullName={fullName} />
        <NotificationBell />
      </Flex>
    </Flex>
  )
})
