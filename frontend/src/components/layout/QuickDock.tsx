import { ControlOutlined } from '@ant-design/icons'
import type { CSSProperties } from 'react'
import { Link, useLocation, useNavigation } from 'react-router'
import { findActiveEntry } from '@/components/layout/active-menu'
import type { MenuEntry } from '@/components/layout/menu.types'
import { DOCK_MAX, DOCK_MAX_PHONE, pickDockEntries, useQuickDockStore } from '@/components/layout/quick-dock.store'
import { usePermission } from '@/permissions'

export interface QuickDockProps {
  menu: readonly MenuEntry[]
  /** Điện thoại: ít mục hơn để mỗi nút vẫn đủ rộng. */
  compact?: boolean
  onCustomize: () => void
}

/** Thanh chuyển trang nhanh nổi ở đáy màn hình (iPad dọc, điện thoại): chạm một lần là sang trang. */
export function QuickDock({ menu, compact = false, onCustomize }: QuickDockProps) {
  const location = useLocation()
  const navigation = useNavigation()
  const { allows } = usePermission()
  const paths = useQuickDockStore((s) => s.paths)

  const visible = menu.filter((m) => allows(m.access))
  const entries = pickDockEntries(visible, paths, compact ? DOCK_MAX_PHONE : DOCK_MAX)
  // Sáng ngay mục vừa chạm, không đợi trang mới tải xong
  const active = findActiveEntry(visible, navigation.location?.pathname ?? location.pathname)?.path

  const activeIndex = entries.findIndex((m) => m.path === active)

  return (
    // Dùng chung kiểu .floating-tabbar với thanh dưới của /qc để hai giao diện đồng bộ
    <nav
      className="floating-tabbar quick-dock"
      aria-label="Chuyển trang nhanh"
      style={{ '--tab-count': entries.length + 1, '--tab-index': Math.max(activeIndex, 0) } as CSSProperties}
    >
      {activeIndex >= 0 && (
        <span className="floating-tabbar__indicator" aria-hidden="true">
          <span key={activeIndex} className="floating-tabbar__pill" />
        </span>
      )}
      {entries.map((m) => {
        const isActive = m.path === active
        return (
          <Link
            key={m.path}
            to={m.path}
            aria-label={m.label}
            aria-current={isActive ? 'page' : undefined}
            className={`floating-tabbar__item${isActive ? ' floating-tabbar__item--active' : ''}`}
          >
            <span className="floating-tabbar__icon">{m.icon}</span>
            <span className="floating-tabbar__label">{m.short ?? m.label}</span>
          </Link>
        )
      })}
      <button type="button" className="floating-tabbar__item" onClick={onCustomize} aria-label="Tuỳ chỉnh thanh chuyển trang">
        <span className="floating-tabbar__icon"><ControlOutlined /></span>
        <span className="floating-tabbar__label">Tuỳ chỉnh</span>
      </button>
    </nav>
  )
}
