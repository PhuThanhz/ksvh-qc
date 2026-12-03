import { LeftOutlined } from '@ant-design/icons'
import { SafeArea, TabBar } from 'antd-mobile'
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
  /** Thanh điều hướng trên đỉnh dành cho iPad & PC (>= 768px). */
  desktopNav?: ReactNode
  headerRight?: ReactNode
  /** Thanh tab dưới đáy dành cho điện thoại (< 768px). */
  footer?: ReactNode
}

/** Khung giao diện /qc thích ứng cả 3 thiết bị: Điện thoại (bottom tab), iPad & PC (top nav + lưới rộng). */
export function MobileLayout({
  title,
  documentTitle,
  rootPath,
  tabs,
  desktopNav,
  headerRight,
  footer,
}: MobileLayoutProps) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { allows } = usePermission()
  const visibleTabs = tabs.filter((t) => allows(t.access))
  const active = visibleTabs.find((t) => t.path === pathname)?.path ?? rootPath
  const activeLabel = visibleTabs.find((t) => t.path === active)?.label
  const showBack = pathname !== rootPath

  useEffect(() => {
    const base = documentTitle || (typeof title === 'string' ? title : 'KSVH QC')
    document.title = activeLabel ? `${activeLabel} · ${base}` : base
  }, [activeLabel, title, documentTitle])

  return (
    <div className="qc-shell">
      <SafeArea position="top" />

      <header className="qc-shell__header">
        <div className="qc-shell__header-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            {showBack && (
              <button
                type="button"
                aria-label="Quay lại"
                onClick={() => navigate(-1)}
                style={{
                  border: '1px solid rgba(15, 23, 42, 0.1)',
                  background: '#f8fafc',
                  color: '#0f172a',
                  width: 34,
                  height: 34,
                  borderRadius: 9,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                <LeftOutlined style={{ fontSize: 13 }} />
              </button>
            )}
            <div style={{ cursor: 'pointer' }} onClick={() => navigate(rootPath)}>
              {title}
            </div>
          </div>

          {desktopNav}

          <div style={{ flexShrink: 0 }}>{headerRight}</div>
        </div>
      </header>

      <main className="qc-shell__main">
        <ContentErrorBoundary>
          <Suspense fallback={<LoadingState />}>
            <Outlet />
          </Suspense>
        </ContentErrorBoundary>
      </main>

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
