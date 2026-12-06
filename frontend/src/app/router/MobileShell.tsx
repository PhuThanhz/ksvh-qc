import {
  AlertOutlined,
  AppstoreOutlined,
  BgColorsOutlined,
  CalendarOutlined,
  CheckSquareOutlined,
} from '@ant-design/icons'
import { ActionSheet, Badge, ConfigProvider as MobileConfig, TabBar, unstableSetRender } from 'antd-mobile'
import mobileVi from 'antd-mobile/es/locales/vi-VN'
import { lazy, Suspense, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { AppLogo } from '@/components/layout/AppLogo'
import type { MenuEntry } from '@/components/layout/menu.types'
import { MobileLayout } from '@/components/layout/MobileLayout'
import { ROUTES } from '@/constants/routes'
import { useLogout, useSession } from '@/features/auth'
import { useFindings, useMyTasks } from '@/features/inspections/hooks/useInspectionData'
import { NotificationBell } from '@/features/notifications'
import { useConfirm } from '@/hooks/useConfirm'
import { useNotify } from '@/hooks/useNotify'

/** Bản vi-VN của antd-mobile dịch sai tên thứ ("Một, Hai…" thay cho Thứ 2, Thứ 3…) → ghi đè thành T2…CN. */
const mobileLocale = {
  ...mobileVi,
  Calendar: { ...mobileVi.Calendar, markItems: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] },
}

const ThemeModal = lazy(() => import('@/features/theme').then((m) => ({ default: m.ThemeModal })))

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
  const location = useLocation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [themeOpen, setThemeOpen] = useState(false)
  const [todayLabel] = useState(() => DATE_FMT.format(new Date()))

  const { data: myTasks } = useMyTasks()
  const { data: findingsPage } = useFindings({ page: 0, size: 50 })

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
    { key: 'overview', label: 'Tổng quan', shortLabel: 'Tổng quan', icon: <AppstoreOutlined /> },
    { key: 'tasks', label: 'Việc chấm', shortLabel: 'Việc chấm', icon: <CheckSquareOutlined />, badge: activeTaskCount },
    { key: 'schedule', label: 'Lịch công việc', shortLabel: 'Lịch việc', icon: <CalendarOutlined /> },
    { key: 'findings', label: 'Lỗi & Nghiệm thu', shortLabel: 'Vi phạm', icon: <AlertOutlined />, badge: urgentFindingCount },
  ]

  const desktopNav = (
    <nav className="qc-shell__desktop-nav" aria-label="Điều hướng KSVH">
      {navItems.map((item) => {
        const isActive = !isExecuteScreen && currentTab === item.key
        return (
          <button
            key={item.key}
            type="button"
            className={isActive ? 'qc-shell__nav-btn qc-shell__nav-btn--active' : 'qc-shell__nav-btn'}
            onClick={() => navigate(`/qc?tab=${item.key}`)}
          >
            {item.icon}
            <span>{item.label}</span>
            {item.badge !== undefined && item.badge > 0 && (
              <span className="qc-shell__nav-badge">{item.badge > 99 ? '99+' : item.badge}</span>
            )}
          </button>
        )
      })}
    </nav>
  )

  const mobileFooter = isExecuteScreen ? null : (
    <TabBar activeKey={currentTab} onChange={(key) => navigate(`/qc?tab=${key}`)}>
      {navItems.map((item) => (
        <TabBar.Item
          key={item.key}
          icon={
            <Badge content={item.badge && item.badge > 0 ? (item.badge > 99 ? '99+' : item.badge) : null}>
              <span style={{ fontSize: 18 }}>{item.icon}</span>
            </Badge>
          }
          title={item.shortLabel}
        />
      ))}
    </TabBar>
  )

  return (
    <MobileConfig locale={mobileLocale}>
      <MobileLayout
        title={
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
            <AppLogo size={36} tile />
            <div style={{ lineHeight: 1.15 }}>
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
        desktopNav={desktopNav}
        footer={mobileFooter}
        headerRight={
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="qc-shell__date-chip">{todayLabel}</span>
            <button
              type="button"
              className="qc-shell__icon-btn"
              title="Đổi chủ đề / hình nền"
              aria-label="Đổi chủ đề hình nền"
              onClick={() => setThemeOpen(true)}
            >
              <BgColorsOutlined style={{ fontSize: 16 }} />
            </button>
            <NotificationBell />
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
              <div
                style={{
                  position: 'relative',
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  background: 'rgba(255, 255, 255, 0.22)',
                  border: '1px solid rgba(255, 255, 255, 0.4)',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  fontSize: 13,
                }}
              >
                {userInitial}
                <span
                  style={{
                    position: 'absolute',
                    right: -1,
                    bottom: -1,
                    width: 9,
                    height: 9,
                    borderRadius: '50%',
                    background: '#10b981',
                    border: '2px solid rgba(15, 23, 42, 0.85)',
                  }}
                />
              </div>
            </div>

            <ActionSheet
              visible={userMenuOpen}
              actions={[
                { text: `${displayName} · ${roleLabel}`, key: 'info', disabled: true },
                {
                  text: 'Đổi chủ đề / Hình nền',
                  key: 'theme',
                  onClick: () => {
                    setUserMenuOpen(false)
                    setThemeOpen(true)
                  },
                },
                { text: 'Đăng xuất', key: 'logout', danger: true, onClick: handleLogout },
              ]}
              onClose={() => setUserMenuOpen(false)}
              cancelText="Đóng"
            />
          </div>
        }
      />

      {themeOpen && (
        <Suspense fallback={null}>
          <ThemeModal open={themeOpen} onClose={() => setThemeOpen(false)} />
        </Suspense>
      )}
    </MobileConfig>
  )
}
