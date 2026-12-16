import {
  AlertOutlined,
  BellOutlined,
  CalendarOutlined,
  CheckSquareOutlined,
  DashboardOutlined,
  HomeFilled,
  UserOutlined,
} from '@ant-design/icons'
import { ConfigProvider as MobileConfig, setDefaultConfig, unstableSetRender } from 'antd-mobile'
import mobileVi from 'antd-mobile/es/locales/vi-VN'
import { lazy, Suspense, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { AppLogo } from '@/components/layout/AppLogo'
import type { MenuEntry } from '@/components/layout/menu.types'
import { MobileLayout } from '@/components/layout/MobileLayout'
import { PwaPrompts } from '@/components/feedback/PwaPrompts'
import { FloatingTabBar } from '@/components/layout/FloatingTabBar'
import { SideNav } from '@/components/layout/SideNav'
import { ROUTES } from '@/constants/routes'
import { useLogout, useSession } from '@/features/auth'
import { useFindings, useMyTasks } from '@/features/inspections/hooks/useInspectionData'
import { NotificationBell, PushInvite, unregisterPushDevice, usePushSync, useUnreadCount } from '@/features/notifications'
import { useConfirm } from '@/hooks/useConfirm'
import { useNotify } from '@/hooks/useNotify'
import { usePwa } from '@/hooks/usePwa'
import { AREA_ACCESS, satisfies } from '@/permissions'
import { requestInstall } from '@/lib/pwa/pwa'
import { QcAccountSheet } from './QcAccountSheet'

/** Bản vi-VN của antd-mobile dịch sai tên thứ ("Một, Hai…" thay cho Thứ 2, Thứ 3…) → ghi đè thành T2…CN. */
const mobileLocale = {
  ...mobileVi,
  Calendar: { ...mobileVi.Calendar, markItems: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] },
  Dialog: { ...mobileVi.Dialog, ok: 'Đã hiểu', confirm: 'Xác nhận', cancel: 'Huỷ' },
}

setDefaultConfig({ locale: mobileLocale })

const ThemeModal = lazy(() => import('@/features/theme').then((m) => ({ default: m.ThemeModal })))
const ChangePasswordModal = lazy(() => import('@/features/auth').then((m) => ({ default: m.ChangePasswordModal })))

// antd-mobile dùng hàm render cũ cho Toast/Dialog; khai báo một lần khi nạp khu vực /qc với React 19.
unstableSetRender((node, container) => {
  const root = createRoot(container)
  root.render(node)
  return async () => root.unmount()
})

const DATE_FMT = new Intl.DateTimeFormat('vi-VN', {
  weekday: 'long',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

export type QcTabKey = 'overview' | 'tasks' | 'schedule' | 'findings'

function cleanName(fullName?: string): string {
  if (!fullName) return 'Người dùng'
  return fullName.replace(/\s*\([^)]*\)/g, '').trim() || fullName
}

export function MobileShell({ tabs }: { tabs: readonly MenuEntry[] }) {
  const { user } = useSession()
  const logout = useLogout()
  const confirm = useConfirm()
  const notify = useNotify()
  usePushSync()
  const location = useLocation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [themeOpen, setThemeOpen] = useState(false)
  const [passwordOpen, setPasswordOpen] = useState(false)
  const { isStandalone } = usePwa()
  const [todayLabel] = useState(() => DATE_FMT.format(new Date()))

  const { data: myTasks } = useMyTasks()
  const { data: findingsPage } = useFindings({ page: 0, size: 50 })
  const { data: unreadData } = useUnreadCount()
  const unreadCount = unreadData?.unreadCount ?? 0

  const activeTaskCount = myTasks?.length ?? 0
  const urgentFindingCount = (findingsPage?.items ?? []).filter(
    (f) => f.status === 'OPEN' || f.status === 'CONFIRMED' || f.status === 'REMEDIATING' || f.status === 'PENDING_VERIFICATION',
  ).length

  const handleLogout = async () => {
    setUserMenuOpen(false)
    const ok = await confirm({
      title: 'Đăng xuất khỏi hệ thống?',
      content: 'Xác nhận thoát khỏi phiên làm việc hiện tại.',
      okText: 'Đăng xuất',
      danger: true,
    })
    if (!ok) return
    await unregisterPushDevice()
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
  const displayName = cleanName(user?.fullName)
  const parts = displayName.split(/\s+/)
  const userInitial = (parts[parts.length - 1]?.[0] ?? 'U').toUpperCase()

  const isExecuteScreen = location.pathname.startsWith('/qc/execute')
  const rawTab = searchParams.get('tab')
  const currentTab: QcTabKey =
    rawTab === 'tasks' || rawTab === 'schedule' || rawTab === 'findings' || rawTab === 'overview'
      ? rawTab
      : 'overview'

  const navItems: { key: QcTabKey; label: string; shortLabel: string; icon: ReactNode; badge?: number }[] = [
    { key: 'overview', label: 'Tổng quan', shortLabel: 'Tổng quan', icon: <HomeFilled /> },
    { key: 'tasks', label: 'Phiếu kiểm tra', shortLabel: 'Kiểm tra', icon: <CheckSquareOutlined />, badge: activeTaskCount },
    { key: 'schedule', label: 'Lịch công việc', shortLabel: 'Lịch việc', icon: <CalendarOutlined /> },
    { key: 'findings', label: 'Lỗi & Nghiệm thu', shortLabel: 'Vi phạm', icon: <AlertOutlined />, badge: urgentFindingCount },
  ]

  // Người có quyền vào cả dashboard (vd. Quản trị) cần lối quay về /admin.
  const canOpenAdmin = satisfies(user, AREA_ACCESS.admin)
  const openAdmin = () => void navigate(ROUTES.admin.root)

  // iPad/PC: sidebar trái; màn hình chấm điểm ẩn để có tối đa chỗ làm việc.
  const sidebarItems = canOpenAdmin
    ? [
        ...navItems,
        { key: 'admin' as const, label: 'Dashboard quản trị', shortLabel: 'Quản trị', icon: <DashboardOutlined />, separated: true },
      ]
    : navItems
  const sidebar = isExecuteScreen ? null : (
    <SideNav
      ariaLabel="Điều hướng KSVH"
      items={sidebarItems}
      activeKey={currentTab}
      onChange={(key) => (key === 'admin' ? openAdmin() : navigate(`/qc?tab=${key}`))}
    />
  )

  // Điện thoại: 6 tab đều nhau kiểu Apple dock, Thông báo nằm ngay cạnh Tài khoản.
  const byKey = (k: QcTabKey) => navItems.find((i) => i.key === k)!
  const tabBarItems = [
    ...(['overview', 'tasks', 'schedule', 'findings'] as const).map((k) => ({ ...byKey(k), label: byKey(k).shortLabel })),
    { key: 'notifications' as const, label: 'Thông báo', icon: <BellOutlined />, badge: unreadCount },
    { key: 'account' as const, label: 'Tài khoản', icon: <UserOutlined /> },
  ]
  const mobileFooter = isExecuteScreen ? null : (
    <FloatingTabBar
      ariaLabel="Điều hướng KSVH"
      items={tabBarItems}
      activeKey={userMenuOpen ? 'account' : notifOpen ? 'notifications' : currentTab}
      onChange={(key) => {
        if (key === 'account') setUserMenuOpen(true)
        else if (key === 'notifications') setNotifOpen(true)
        else navigate(`/qc?tab=${key}`)
      }}
    />
  )

  return (
    <MobileConfig locale={mobileLocale}>
      <MobileLayout
        title={
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
            <AppLogo size={36} tile />
            <div className="qc-shell__brand-text" style={{ lineHeight: 1.15 }}>
              <div style={{ fontWeight: 700, fontSize: 15.5, letterSpacing: '0.06em', color: '#ffffff' }}>KSVH QC</div>
              <div
                style={{
                  fontSize: 9,
                  fontWeight: 500,
                  letterSpacing: '0.2em',
                  textTransform: 'uppercase',
                  color: 'rgba(255, 255, 255, 0.72)',
                }}
              >
                Kiểm soát vận hành
              </div>
            </div>
          </div>
        }
        documentTitle="KSVH QC"
        rootPath={ROUTES.qc.root}
        tabs={tabs}
        sidebar={sidebar}
        footer={mobileFooter}
        headerRight={
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="qc-shell__date-chip">{todayLabel}</span>
            {/* Đổi chủ đề / hình nền nằm trong menu tài khoản (bấm vào tên) để thanh đầu gọn hơn. */}
            <NotificationBell open={notifOpen} onOpenChange={setNotifOpen} />
            <div
              role="button"
              tabIndex={0}
              aria-label="Tài khoản cá nhân"
              className="qc-shell__user-pill"
              onClick={() => setUserMenuOpen(true)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') setUserMenuOpen(true)
              }}
            >
              <div className="qc-shell__user-label">
                <div style={{ fontSize: 12.5, fontWeight: 600, color: '#ffffff' }}>{displayName}</div>
                <div style={{ fontSize: 11, color: 'rgba(255, 255, 255, 0.74)' }}>{roleLabel}</div>
              </div>
              <div className="qc-shell__avatar" aria-hidden>
                {userInitial}
              </div>
            </div>

            <QcAccountSheet
              open={userMenuOpen}
              onClose={() => setUserMenuOpen(false)}
              displayName={displayName}
              roleLabel={roleLabel}
              initial={userInitial}
              showInstall={!isStandalone}
              onOpenAdmin={
                canOpenAdmin
                  ? () => {
                      setUserMenuOpen(false)
                      openAdmin()
                    }
                  : undefined
              }
              onProfile={() => {
                setUserMenuOpen(false)
                void navigate(ROUTES.qc.profile)
              }}
              onTheme={() => {
                setUserMenuOpen(false)
                setThemeOpen(true)
              }}
              onChangePassword={() => {
                setUserMenuOpen(false)
                setPasswordOpen(true)
              }}
              onInstall={() => {
                setUserMenuOpen(false)
                void requestInstall()
              }}
              onLogout={handleLogout}
            />
          </div>
        }
      />

      <PwaPrompts />
      <PushInvite />

      {themeOpen && (
        <Suspense fallback={null}>
          <ThemeModal open={themeOpen} onClose={() => setThemeOpen(false)} />
        </Suspense>
      )}
      {passwordOpen && (
        <Suspense fallback={null}>
          <ChangePasswordModal open={passwordOpen} onClose={() => setPasswordOpen(false)} />
        </Suspense>
      )}
    </MobileConfig>
  )
}
