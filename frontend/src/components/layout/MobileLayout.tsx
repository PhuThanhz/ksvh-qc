import { NavBar, SafeArea, TabBar } from 'antd-mobile'
import { Suspense, useEffect, type ReactNode } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router'
import { ContentErrorBoundary } from '@/components/feedback/ContentErrorBoundary'
import { LoadingState } from '@/components/feedback/LoadingState'
import type { MenuEntry } from '@/components/layout/menu.types'
import { usePermission } from '@/permissions'

export interface MobileLayoutProps {
  title: ReactNode
  documentTitle?: string
  rootPath: string
  tabs: readonly MenuEntry[]
  headerRight?: ReactNode
  footer?: ReactNode
  /** Ẩn thanh tiêu đề chung khi trang tự có NavBar riêng (vd màn chấm). */
  hideHeader?: boolean
}

/** Khung giao diện điện thoại: thanh tiêu đề + tab dưới đáy, thao tác một tay, tránh tai thỏ/thanh home. */
export function MobileLayout({ title, documentTitle, rootPath, tabs, headerRight, footer, hideHeader }: MobileLayoutProps) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { allows } = usePermission()
  const visibleTabs = tabs.filter((t) => allows(t.access))
  const active = visibleTabs.find((t) => t.path === pathname)?.path ?? rootPath
  const activeLabel = visibleTabs.find((t) => t.path === active)?.label

  useEffect(() => {
    const base = documentTitle || (typeof title === 'string' ? title : 'KSVH QC')
    document.title = activeLabel ? `${activeLabel} · ${base}` : base
  }, [activeLabel, title, documentTitle])

  return (
    <div
      style={{
        minHeight: 'calc(100vh / var(--app-zoom))',
        background: 'var(--app-chrome-solid)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'stretch',
      }}
    >
      <div
        style={{
          // Không khoá cột hẹp: điện thoại, iPad, PC đều dùng hết chiều rộng; từng trang tự giới hạn bề rộng nội dung.
          width: '100%',
          // Chiều cao cố định để <main> là vùng cuộn → các thanh `position: sticky` bên trong dính được.
          height: 'calc(100dvh / var(--app-zoom))',
          display: 'flex',
          flexDirection: 'column',
          background: 'var(--app-surface)',
          position: 'relative',
        }}
      >
        <SafeArea position="top" />
        {!hideHeader && (
          <NavBar
            backIcon={pathname !== rootPath}
            onBack={() => navigate(-1)}
            right={headerRight}
            style={{
              background: 'var(--app-surface)',
              boxShadow: '0 1px 0 var(--app-border), 0 2px 8px rgba(15, 23, 42, 0.04)',
              fontWeight: 600,
              // Màn rộng: căn tiêu đề/nút theo cùng khung 1200px với nội dung trang.
              paddingInline: 'max(12px, calc((100% - 1200px) / 2))',
              position: 'relative',
              zIndex: 2,
            }}
          >
            {title}
          </NavBar>
        )}
        <main style={{ flex: 1, minHeight: 0, overflowY: 'auto', background: 'var(--app-surface-sunken)' }}>
          <ContentErrorBoundary>
            <Suspense fallback={<LoadingState />}>
              <Outlet />
            </Suspense>
          </ContentErrorBoundary>
        </main>
        {footer !== undefined ? (
          footer && (
            <div style={{ background: 'var(--app-surface)', borderTop: '1px solid var(--app-border)' }}>
              {/* Màn rộng: gom thanh tab vào giữa, không trải hết bề ngang */}
              <div style={{ maxWidth: 640, margin: '0 auto' }}>{footer}</div>
            </div>
          )
        ) : visibleTabs.length > 1 ? (
          <TabBar
            activeKey={active}
            onChange={(key) => navigate(key)}
            style={{ background: 'var(--app-surface)', borderTop: '1px solid var(--app-border)' }}
          >
            {visibleTabs.map((t) => (
              <TabBar.Item key={t.path} icon={t.icon} title={t.label} />
            ))}
          </TabBar>
        ) : null}
        <SafeArea position="bottom" />
      </div>
    </div>
  )
}
