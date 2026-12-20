import {
  AlertOutlined,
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
import { isAwaitingAcceptance } from '@/features/inspections/components/mobile/taskFilters'
import { useFindings, useMyTasks } from '@/features/inspections/hooks/useInspectionData'
import { NotificationBell, PushInvite, unregisterPushDevice, usePushSync } from '@/features/notifications'
import { useConfirm } from '@/hooks/useConfirm'
import { useNotify } from '@/hooks/useNotify'
import { usePwa } from '@/hooks/usePwa'
import { AREA_ACCESS, PERMISSIONS, satisfies } from '@/permissions'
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
  const [themeOpen, setThemeOpen] = useState(false)
  const [passwordOpen, setPasswordOpen] = useState(false)
  const { isStandalone } = usePwa()
  const [todayLabel] = useState(() => DATE_FMT.format(new Date()))

  const { data: myTasks } = useMyTasks()
  const { data: findingsPage } = useFindings({ page: 0, size: 50 })

  const canPerform = satisfies(user, PERMISSIONS.INSPECTION.PERFORM)
  const newTaskCount = myTasks?.filter(isAwaitingAcceptance).length ?? 0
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
    { key: 'overview', label: 'Trang chủ', shortLabel: 'Trang chủ', icon: <HomeFilled /> },
    { key: 'tasks', label: canPerform ? 'Việc của tôi' : 'Phiếu kiểm tra', shortLabel: canPerform ? 'Việc của tôi' : 'Kiểm tra', icon: <CheckSquareOutlined />, badge: newTaskCount },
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
      activeKey={location.pathname === ROUTES.qc.profile ? null : currentTab}
      onChange={(key) => (key === 'admin' ? openAdmin() : navigate(`/qc?tab=${key}`))}
    />
  )

  const tabBarItems = [
    ...navItems.map((item) => ({ ...item, label: item.shortLabel })),
    { key: 'account' as const, label: 'Tài khoản', icon: <UserOutlined /> },
  ]
  const activeMobileTab = userMenuOpen || location.pathname === ROUTES.qc.profile ? 'account' : currentTab
  const mobileFooter = isExecuteScreen ? null : (
    <FloatingTabBar
      ariaLabel="Điều hướng KSVH"
      items={tabBarItems}
      activeKey={activeMobileTab}
      onChange={(key) => {
        if (key === 'account') setUserMenuOpen(true)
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
            <div className="qc-shell__brand-text">
              <div className="qc-shell__brand-title">KSVH QC</div>
              <div className="qc-shell__brand-caption">Kiểm soát vận hành</div>
            </div>
          </div>
        }
        documentTitle="KSVH QC"
        rootPath={ROUTES.qc.root}
        hideBack={isExecuteScreen}
        tabs={tabs}
        sidebar={sidebar}
        footer={mobileFooter}
        headerRight={
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="qc-shell__date-chip">{todayLabel}</span>
            <NotificationBell />
            <button
              type="button"
              aria-label="Tài khoản cá nhân"
              className={isExecuteScreen ? 'qc-shell__user-pill' : 'qc-shell__user-pill qc-shell__user-pill--desktop'}
              onClick={() => setUserMenuOpen(true)}
            >
              <span className="qc-shell__user-label">
                <span className="qc-shell__user-name">{displayName}</span>
                <span className="qc-shell__user-role">{roleLabel}</span>
              </span>
              <span className="qc-shell__avatar" aria-hidden>
                {userInitial}
              </span>
            </button>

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
