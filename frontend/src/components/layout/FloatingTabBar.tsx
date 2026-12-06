import type { ReactNode } from 'react'

export interface FloatingTabItem<K extends string> {
  key: K
  label: string
  icon: ReactNode
  badge?: number
}

interface Props<K extends string> {
  items: readonly FloatingTabItem<K>[]
  activeKey: K
  onChange: (key: K) => void
  ariaLabel?: string
}

/** Thanh tab nổi kiểu iOS cho điện thoại: kính mờ, bo tròn, tab đang chọn có nền dạng viên thuốc. */
export function FloatingTabBar<K extends string>({ items, activeKey, onChange, ariaLabel = 'Điều hướng' }: Props<K>) {
  return (
    <nav className="floating-tabbar" aria-label={ariaLabel}>
      {items.map((item) => {
        const active = item.key === activeKey
        const badge = item.badge && item.badge > 0 ? (item.badge > 99 ? '99+' : String(item.badge)) : null
        return (
          <button
            key={item.key}
            type="button"
            className={active ? 'floating-tabbar__item floating-tabbar__item--active' : 'floating-tabbar__item'}
            aria-current={active ? 'page' : undefined}
            onClick={() => onChange(item.key)}
          >
            <span className="floating-tabbar__icon">
              {item.icon}
              {badge && <span className="floating-tabbar__badge">{badge}</span>}
            </span>
            <span className="floating-tabbar__label">{item.label}</span>
          </button>
        )
      })}
    </nav>
  )
}
