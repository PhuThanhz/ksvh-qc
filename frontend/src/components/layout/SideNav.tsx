import type { ReactNode } from 'react'

export interface SideNavItem<K extends string> {
  key: K
  label: string
  /** Nhãn ngắn cho sidebar thu gọn (iPad dọc). */
  shortLabel?: string
  icon: ReactNode
  badge?: number
  /** Tách khỏi nhóm phía trên bằng một vạch mảnh (vd. lối chuyển sang khu vực khác). */
  separated?: boolean
}

interface Props<K extends string> {
  items: readonly SideNavItem<K>[]
  /** null: không mục nào đang chọn (vd. đang ở màn hình con). */
  activeKey: K | null
  onChange: (key: K) => void
  ariaLabel?: string
}

/**
 * Sidebar kính mờ bo tròn cho iPad & PC (>= 768px).
 * iPad dọc: thu gọn (biểu tượng + nhãn ngắn bên dưới); iPad ngang/PC: đầy đủ (biểu tượng + nhãn + số đếm).
 * Thu gọn hay đầy đủ do CSS quyết định theo độ rộng màn hình.
 */
export function SideNav<K extends string>({ items, activeKey, onChange, ariaLabel = 'Điều hướng' }: Props<K>) {
  return (
    <nav className="side-nav" aria-label={ariaLabel}>
      {items.map((item) => {
        const active = item.key === activeKey
        const badge = item.badge && item.badge > 0 ? (item.badge > 99 ? '99+' : String(item.badge)) : null
        return (
          <button
            key={item.key}
            type="button"
            className={[
              'side-nav__item',
              active && 'side-nav__item--active',
              item.separated && 'side-nav__item--separated',
            ]
              .filter(Boolean)
              .join(' ')}
            aria-current={active ? 'page' : undefined}
            title={item.label}
            onClick={() => onChange(item.key)}
          >
            <span className="side-nav__icon">
              {item.icon}
              {badge && <span className="side-nav__dot">{badge}</span>}
            </span>
            <span className="side-nav__label">{item.label}</span>
            <span className="side-nav__short">{item.shortLabel ?? item.label}</span>
            {badge && <span className="side-nav__badge">{badge}</span>}
          </button>
        )
      })}
    </nav>
  )
}
