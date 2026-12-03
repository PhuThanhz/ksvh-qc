import { AlertOutlined, BellOutlined, CheckSquareOutlined, UserOutlined } from '@ant-design/icons'
import { ActionSheet, Badge, ConfigProvider as MobileConfig, Popup, TabBar, unstableSetRender } from 'antd-mobile'
import mobileVi from 'antd-mobile/es/locales/vi-VN'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import type { MenuEntry } from '@/components/layout/menu.types'
import { MobileLayout } from '@/components/layout/MobileLayout'
import { ROUTES } from '@/constants/routes'
import { useLogout, useSession } from '@/features/auth'
import { NotificationBell } from '@/features/notifications'
import { NotificationList } from '@/features/notifications/components/NotificationList'
import { useUnreadCount } from '@/features/notifications/hooks/useNotifications'
import { useConfirm } from '@/hooks/useConfirm'
import { useNotify } from '@/hooks/useNotify'

// antd-mobile dùng hàm render cũ cho Toast/Dialog; khai báo một lần khi nạp khu vực /qc với React 19.
unstableSetRender((node, container) => {
  const root = createRoot(container)
  root.render(node)
  return async () => root.unmount()
})

export function MobileShell({ tabs }: { tabs: readonly MenuEntry[] }) {
  const { user } = useSession()
  const logout = useLogout()
  const confirm = useConfirm()
  const notify = useNotify()
  const location = useLocation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)

  const { data: unreadData } = useUnreadCount()
  const unreadCount = unreadData?.unreadCount ?? 0

  const handleLogout = async () => {
    setUserMenuOpen(false)
    const ok = await confirm({
      title: 'Đăng xuất?',
      content: 'Xác nhận thoát khỏi phiên làm việc hiện tại.',
      okText: 'Đăng xuất',
      danger: true,
    })
    if (!ok) return
    logout.mutate(undefined, {
      onSuccess: () => notify.info('Đã đăng xuất thành công'),
    })
  }

  const isStore = user?.roles?.includes('STORE_MANAGER') ?? false
  const roleLabel = isStore
    ? 'Cửa hàng trưởng'
    : user?.roles?.includes('SYSTEM_ADMIN')
      ? 'Quản trị hệ thống'
      : 'Chuyên viên KSVH'
  const userInitial = user?.fullName ? user.fullName.trim().charAt(0).toUpperCase() : 'U'

  const isExecuteScreen = location.pathname.startsWith('/qc/execute')
  const currentTab = searchParams.get('tab') === 'findings' ? 'findings' : 'tasks'

  const mobileFooter = isExecuteScreen ? null : (
    <TabBar
      activeKey={currentTab}
      onChange={(key) => {
        if (key === 'tasks') navigate('/qc?tab=tasks')
        else if (key === 'findings') navigate('/qc?tab=findings')
        else if (key === 'notifications') setNotifOpen(true)
        else if (key === 'profile') setUserMenuOpen(true)
      }}
    >
      <TabBar.Item key="tasks" icon={<CheckSquareOutlined style={{ fontSize: 18 }} />} title="Việc của tôi" />
      <TabBar.Item key="findings" icon={<AlertOutlined style={{ fontSize: 18 }} />} title="Lỗi vi phạm" />
      <TabBar.Item
        key="notifications"
        icon={
          <Badge content={unreadCount > 0 ? (unreadCount > 99 ? '99+' : unreadCount) : null}>
            <BellOutlined style={{ fontSize: 18 }} />
          </Badge>
        }
        title="Thông báo"
      />
      <TabBar.Item key="profile" icon={<UserOutlined style={{ fontSize: 18 }} />} title="Tài khoản" />
    </TabBar>
  )

  return (
    <MobileConfig locale={mobileVi}>
      <MobileLayout
        title={
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
            <span
              style={{
                width: 24,
                height: 24,
                borderRadius: 6,
                background: 'linear-gradient(135deg, #1677ff 0%, #003eb3 100%)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                fontSize: 11,
                fontWeight: 800,
                letterSpacing: -0.5,
                boxShadow: '0 2px 5px rgba(22, 119, 255, 0.35)',
              }}
            >
              QC
            </span>
            <span style={{ fontWeight: 700, fontSize: 16 }}>KSVH QC</span>
          </div>
        }
        documentTitle="KSVH QC"
        rootPath={ROUTES.qc.root}
        tabs={tabs}
        footer={mobileFooter}
        headerRight={
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <NotificationBell isMobile />
            <div
              role="button"
              tabIndex={0}
              aria-label="Tài khoản cá nhân"
              onClick={() => setUserMenuOpen(true)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') setUserMenuOpen(true)
              }}
              style={{
                width: 30,
                height: 30,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, var(--app-primary, #1677ff) 0%, #003eb3 100%)',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: 13,
                cursor: 'pointer',
                boxShadow: '0 1px 4px rgba(0,0,0,0.15)',
                userSelect: 'none',
              }}
            >
              {userInitial}
            </div>
            <ActionSheet
              visible={userMenuOpen}
              actions={[
                { text: `${user?.fullName ?? ''} · ${roleLabel}`, key: 'info', disabled: true },
                { text: 'Đăng xuất', key: 'logout', danger: true, onClick: handleLogout },
              ]}
              onClose={() => setUserMenuOpen(false)}
              cancelText="Đóng"
            />
          </div>
        }
      />

      <Popup
        visible={notifOpen}
        onMaskClick={() => setNotifOpen(false)}
        position="bottom"
        bodyStyle={{ height: '75vh', borderTopLeftRadius: 16, borderTopRightRadius: 16, overflowY: 'auto' }}
      >
        <div
          style={{
            padding: '14px 16px 10px',
            borderBottom: '1px solid #f1f5f9',
            fontWeight: 600,
            fontSize: 15,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span>Thông báo</span>
          <button
            type="button"
            onClick={() => setNotifOpen(false)}
            style={{ background: 'none', border: 'none', color: '#64748b', fontSize: 13, cursor: 'pointer' }}
          >
            Đóng
          </button>
        </div>
        <NotificationList onItemClick={() => setNotifOpen(false)} />
      </Popup>
    </MobileConfig>
  )
}
