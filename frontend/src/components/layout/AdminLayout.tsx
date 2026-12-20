import { CloseOutlined } from '@ant-design/icons'
import { Button, Drawer, Flex, Grid, Layout, Typography } from 'antd'
import { Suspense, useState } from 'react'
import { Outlet, useLocation } from 'react-router'
import { ContentErrorBoundary } from '@/components/feedback/ContentErrorBoundary'
import { LoadingState } from '@/components/feedback/LoadingState'
import { AmbientCanvas } from '@/components/layout/AmbientCanvas'
import { AppHeader } from '@/components/layout/AppHeader'
import { AppLogo } from '@/components/layout/AppLogo'
import { NavigationProgress } from '@/components/layout/NavigationProgress'
import type { LayoutUser, MenuEntry } from '@/components/layout/menu.types'
import { useTruncatedTitle } from '@/hooks/useTruncatedTitle'
import { Sidebar } from '@/components/layout/Sidebar'
import { SidebarProfile } from '@/components/layout/SidebarProfile'

export interface AdminLayoutProps {
  menu: readonly MenuEntry[]
  user: LayoutUser | null
  onLogout: () => void
  loggingOut?: boolean
  /** Có khi người dùng được vào giao diện chấm /qc. */
  onOpenQc?: () => void
}

function BrandHeader({
  collapsed,
  borderColor,
  onClose,
}: {
  collapsed: boolean
  borderColor: string
  onClose?: () => void
}) {
  return (
    <Flex
      align="center"
      justify={collapsed ? 'center' : 'space-between'}
      style={{
        height: 68,
        paddingInline: collapsed ? 0 : 18,
        borderBottom: `1px solid ${borderColor}`,
        flexShrink: 0,
      }}
    >
      <Flex align="center" gap={12}>
        <AppLogo size={36} tile />
        {!collapsed && (
          <Flex vertical style={{ lineHeight: 1.15, overflow: 'hidden' }}>
            <Typography.Text
              strong
              style={{
                fontSize: 18,
                fontWeight: 700,
                letterSpacing: '0.04em',
                color: '#ffffff',
                textTransform: 'uppercase',
              }}
            >
              KSVH QC
            </Typography.Text>
            <Typography.Text
              style={{
                fontSize: 12,
                fontWeight: 500,
                marginTop: 3,
                color: 'rgba(255, 255, 255, 0.7)',
                whiteSpace: 'nowrap',
              }}
            >
              Kiểm soát vận hành
            </Typography.Text>
          </Flex>
        )}
      </Flex>
      {onClose && (
        <Button
          type="text"
          shape="circle"
          icon={<CloseOutlined style={{ color: 'rgba(255, 255, 255, 0.75)', fontSize: 16 }} />}
          onClick={onClose}
          aria-label="Đóng thanh điều hướng"
        />
      )}
    </Flex>
  )
}

/** Khung dashboard: sidebar kính bo tròn nổi trên hình nền, thanh đầu trang trong suốt, thẻ nội dung xám sáng. */
export function AdminLayout({ menu, user, onLogout, loggingOut, onOpenQc }: AdminLayoutProps) {
  const screens = Grid.useBreakpoint()
  const isDesktop = screens.lg ?? true
  const { pathname } = useLocation()

  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  const showTruncatedTitle = useTruncatedTitle()

  const handleToggle = () => {
    if (isDesktop) {
      setCollapsed((c) => !c)
    } else {
      setMobileOpen((o) => !o)
    }
  }

  return (
    <Layout className="app-shell app-shell--themed app-shell--tone-dark" onMouseOver={showTruncatedTitle} style={{ minHeight: 'calc(100vh / var(--app-zoom))', background: 'transparent', position: 'relative' }}>
      <AmbientCanvas />
      {isDesktop ? (
        <Layout.Sider
          collapsible
          collapsed={collapsed}
          trigger={null}
          theme="dark"
          width={284}
          collapsedWidth={72}
          className="app-sidebar"
          style={{
            position: 'sticky',
            top: 'var(--sidebar-gap)',
            height: 'calc(100vh / var(--app-zoom) - 2 * var(--sidebar-gap))',
            display: 'flex',
            flexDirection: 'column',
            zIndex: 100,
          }}
        >
          <Flex vertical style={{ height: '100%', overflow: 'hidden' }}>
            <BrandHeader collapsed={collapsed} borderColor="rgba(255, 255, 255, 0.12)" />
            <div style={{ flex: 1, overflowY: 'auto' }}>
              <Sidebar menu={menu} collapsed={collapsed} />
            </div>
            <SidebarProfile
              user={user}
              onLogout={onLogout}
              loggingOut={loggingOut}
              onOpenQc={onOpenQc}
              collapsed={collapsed}
            />
          </Flex>
        </Layout.Sider>
      ) : (
        <Drawer
          placement="left"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          size={280}
          closable={false}
          className="app-sidebar mobile-navigation"
          // Drawer nằm ngoài khung app (portal ra body) → gắn lại lớp giao diện kính tối để menu giống sidebar PC.
          rootClassName="app-shell--themed app-shell--tone-dark"
          styles={{ body: { padding: 0 } }}
        >
          <Flex vertical style={{ height: '100%' }}>
            <BrandHeader collapsed={false} borderColor="rgba(255, 255, 255, 0.12)" onClose={() => setMobileOpen(false)} />
            <div style={{ flex: 1, overflowY: 'auto' }}>
              <Sidebar menu={menu} onSelect={() => setMobileOpen(false)} />
            </div>
            <SidebarProfile
              user={user}
              onLogout={onLogout}
              loggingOut={loggingOut}
              onOpenQc={onOpenQc}
              collapsed={false}
            />
          </Flex>
        </Drawer>
      )}

      <Layout className="app-main" style={{ minWidth: 0, background: 'transparent', position: 'relative', zIndex: 1 }}>
        <Layout.Header
          className="topbar"
          style={{
            paddingInline: isDesktop ? 24 : 16,
            height: 66,
            lineHeight: '66px',
            position: 'sticky',
            top: 0,
            zIndex: 99,
          }}
        >
          <AppHeader fullName={user?.fullName} onToggleSidebar={handleToggle} collapsed={collapsed} />
          <NavigationProgress />
        </Layout.Header>

        <Layout.Content
          className="app-content"
          style={{
            padding: isDesktop ? '10px 24px 32px' : '10px 16px 16px',
            minHeight: 'calc(100vh / var(--app-zoom) - 66px)',
          }}
        >
          <ContentErrorBoundary>
            <Suspense fallback={<LoadingState />}>
              {/* key theo đường dẫn: mỗi trang mới hiện ra với hiệu ứng mờ dần nhẹ */}
              <div key={pathname} className="page-enter">
                <Outlet />
              </div>
            </Suspense>
          </ContentErrorBoundary>
        </Layout.Content>
      </Layout>
    </Layout>
  )
}
