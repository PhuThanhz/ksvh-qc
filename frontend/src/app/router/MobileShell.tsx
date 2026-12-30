import { DashboardOutlined } from '@ant-design/icons'
import { ConfigProvider as MobileConfig, setDefaultConfig, unstableSetRender } from 'antd-mobile'
import mobileVi from 'antd-mobile/es/locales/vi-VN'
import { lazy, Suspense, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { UserAvatar } from '@/components/data-display/UserAvatar'
import { AppLogo } from '@/components/layout/AppLogo'
import type { MenuEntry } from '@/components/layout/menu.types'
import { MobileLayout } from '@/components/layout/MobileLayout'
import { PwaPrompts } from '@/components/feedback/PwaPrompts'
import { FloatingTabBar } from '@/components/layout/FloatingTabBar'
import { NavIcon, type NavIconName } from '@/components/layout/NavIcon'
import { SideNav } from '@/components/layout/SideNav'
import { ROUTES } from '@/constants/routes'
import { useLogout, useSession } from '@/features/auth'
import { isAwaitingAcceptance } from '@/features/inspections/components/mobile/taskFilters'
import { useFindings, useMyTasks } from '@/features/inspections/hooks/useInspectionData'
import { useStoreWork } from '@/features/inspections/hooks/useStoreWork'
import { NotificationBell, PushInvite, unregisterPushDevice, usePushSync } from '@/features/notifications'
import { useConfirm } from '@/hooks/useConfirm'
import { useNotify } from '@/hooks/useNotify'
import { usePwa } from '@/hooks/usePwa'
import { AREA_ACCESS, PERMISSIONS, primaryRoleLabel, satisfies, usesStoreView } from '@/permissions'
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
  const canVerify = satisfies(user, PERMISSIONS.FINDING.VERIFY)
  const storeView = usesStoreView(user)
  const storeWork = useStoreWork(storeView)
  const newTaskCount = myTasks?.filter(isAwaitingAcceptance).length ?? 0
  // Người nghiệm thu: chỉ đếm lỗi chờ chính mình, không đếm lỗi đang nằm ở cửa hàng
  const urgentFindingCount = (findingsPage?.items ?? []).filter(
    (f) => f.status === 'PENDING_VERIFICATION' || (!canVerify && (f.status === 'OPEN' || f.status === 'CONFIRMED' || f.status === 'REMEDIATING')),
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

  const roleLabel = primaryRoleLabel(user?.roles)
  const displayName = cleanName(user?.fullName)

  const isExecuteScreen = location.pathname.startsWith('/qc/execute')
  const rawTab = searchParams.get('tab')
  const currentTab: QcTabKey =
    rawTab === 'tasks' || rawTab === 'schedule' || rawTab === 'findings' || rawTab === 'overview'
      ? rawTab
      : 'overview'

  // Cửa hàng trưởng: lỗi là việc chính nên đứng ngay sau Trang chủ; số đỏ chỉ đếm việc đang chờ họ làm.
  const navDefs: { key: QcTabKey; label: string; shortLabel: string; iconName: NavIconName; badge?: number }[] = storeView ? [
    { key: 'overview', label: 'Trang chủ', shortLabel: 'Trang chủ', iconName: 'home' },
    { key: 'findings', label: 'Lỗi cần xử lý', shortLabel: 'Lỗi', iconName: 'alert', badge: storeWork.totals.respond + storeWork.totals.remediate },
    { key: 'tasks', label: 'Biên bản', shortLabel: 'Biên bản', iconName: 'tasks', badge: storeWork.awaitingTotal },
    { key: 'schedule', label: 'Lịch kiểm tra', shortLabel: 'Lịch', iconName: 'calendar' },
  ] : [
    { key: 'overview', label: 'Trang chủ', shortLabel: 'Trang chủ', iconName: 'home' },
    { key: 'tasks', label: canPerform ? 'Việc của tôi' : 'Phiếu kiểm tra', shortLabel: canPerform ? 'Việc của tôi' : 'Kiểm tra', iconName: 'tasks', badge: newTaskCount },
    { key: 'schedule', label: 'Lịch công việc', shortLabel: 'Lịch việc', iconName: 'calendar' },
    { key: 'findings', label: 'Lỗi & Nghiệm thu', shortLabel: 'Vi phạm', iconName: 'alert', badge: urgentFindingCount },
  ]

  const navItems = navDefs.map((item) => ({ ...item, icon: <NavIcon name={item.iconName} /> }))

  // Người có quyền vào cả dashboard (vd. Quản trị) cần lối quay về /admin.
  const canOpenAdmin = satisfies(user, AREA_ACCESS.admin)
  const openAdmin = () => void navigate(ROUTES.admin.root)

  // Máy tính: menu trái; điện thoại và iPad: thanh tab dưới (đổi bằng CSS). Màn hình chấm điểm ẩn để có tối đa chỗ làm việc.
  const sidebarItems = canOpenAdmin
    ? [
        ...navItems,
        { key: 'admin' as const, label: 'Cổng quản trị', shortLabel: 'Quản trị', icon: <DashboardOutlined />, separated: true },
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
    ...navItems.map((item) => ({ ...item, label: item.shortLabel, activeIcon: <NavIcon name={item.iconName} solid /> })),
    { key: 'account' as const, label: 'Tài khoản', icon: <UserAvatar avatarKey={user?.avatarKey} name={user?.fullName} className="floating-tabbar__avatar" /> },
  ]
  const activeMobileTab = userMenuOpen || location.pathname === ROUTES.qc.profile ? 'account' : currentTab
  const mobileFooter = isExecuteScreen ? null : (
    <FloatingTabBar
      ariaLabel="Điều hướng KSVH"
      items={tabBarItems}
      activeKey={activeMobileTab}
      onChange={(key) => {
        if (key === 'account') setUserMenuOpen(true)
        else if (key === activeMobileTab) {
          // Chạm lại tab đang mở: cuộn về đầu trang như iOS
          document.querySelector('.qc-shell__main')?.scrollTo({ top: 0, behavior: 'smooth' })
        } else navigate(`/qc?tab=${key}`)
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
              <UserAvatar avatarKey={user?.avatarKey} name={user?.fullName} className="qc-shell__avatar" />
            </button>

            <QcAccountSheet
              open={userMenuOpen}
              onClose={() => setUserMenuOpen(false)}
              displayName={displayName}
              roleLabel={roleLabel}
              avatarKey={user?.avatarKey}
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
