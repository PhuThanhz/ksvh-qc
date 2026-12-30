import { LeftOutlined } from '@ant-design/icons'
import { SafeArea, TabBar } from 'antd-mobile'
import { Suspense, useEffect, useRef, type ReactNode } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router'
import { ContentErrorBoundary } from '@/components/feedback/ContentErrorBoundary'
import { LoadingState } from '@/components/feedback/LoadingState'
import { AmbientCanvas } from '@/components/layout/AmbientCanvas'
import type { MenuEntry } from '@/components/layout/menu.types'
import { usePermission } from '@/permissions'

export interface MobileLayoutProps {
  title: ReactNode
  documentTitle?: string
  rootPath: string
  hideBack?: boolean
  tabs: readonly MenuEntry[]
  /** Sidebar bên trái dành cho iPad & PC (>= 768px); điện thoại ẩn, dùng `footer`. */
  sidebar?: ReactNode
  headerRight?: ReactNode
  /** Thanh tab dưới đáy dành cho điện thoại (< 768px). */
  footer?: ReactNode
}

/** Khung giao diện /qc đồng bộ Lotus Data Hub (Ambient Canvas + Frosted Glass) trên Điện thoại, iPad & PC. */
export function MobileLayout({
  title,
  documentTitle,
  rootPath,
  hideBack = false,
  tabs,
  sidebar,
  headerRight,
  footer,
}: MobileLayoutProps) {
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const mainRef = useRef<HTMLElement>(null)
  const workspaceTab = new URLSearchParams(search).get('tab')
  const { allows } = usePermission()
  const visibleTabs = tabs.filter((t) => allows(t.access))
  const active = visibleTabs.find((t) => t.path === pathname)?.path ?? rootPath
  const activeLabel = visibleTabs.find((t) => t.path === active)?.label
  const showBack = pathname !== rootPath && !hideBack

  useEffect(() => {
    const base = documentTitle || (typeof title === 'string' ? title : 'KSVH QC')
    document.title = activeLabel ? `${activeLabel} · ${base}` : base
  }, [activeLabel, title, documentTitle])

  useEffect(() => {
    mainRef.current?.scrollTo(0, 0)
  }, [pathname, workspaceTab])

  return (
    <div className="qc-shell app-shell--themed app-shell--tone-dark">
      <AmbientCanvas />
      <SafeArea position="top" />

      <header className="qc-shell__header">
        <div className="qc-shell__header-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            {showBack && (
              <button
                type="button"
                aria-label="Quay lại"
                onClick={() => navigate(-1)}
                className="qc-shell__icon-btn"
                style={{ borderRadius: 10, flexShrink: 0 }}
              >
                <LeftOutlined style={{ fontSize: 13 }} />
              </button>
            )}
            <div style={{ cursor: 'pointer' }} onClick={() => navigate(rootPath)}>
              {title}
            </div>
          </div>

          <div style={{ flexShrink: 0 }}>{headerRight}</div>
        </div>
      </header>

      <div className="qc-shell__body">
        {sidebar && <aside className="qc-shell__sidebar">{sidebar}</aside>}
        <main className="qc-shell__main" ref={mainRef}>
          <ContentErrorBoundary>
            <Suspense fallback={<LoadingState />}>
              <Outlet />
            </Suspense>
          </ContentErrorBoundary>
        </main>
      </div>

      {footer !== undefined ? (
        footer && <div className="qc-shell__footer">{footer}</div>
      ) : visibleTabs.length > 1 ? (
        <div className="qc-shell__footer">
          <TabBar activeKey={active} onChange={(key) => navigate(key)}>
            {visibleTabs.map((t) => (
              <TabBar.Item key={t.path} icon={t.icon} title={t.label} />
            ))}
          </TabBar>
        </div>
      ) : null}

      <SafeArea position="bottom" />
    </div>
  )
}
