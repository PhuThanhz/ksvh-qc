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
  /** Mục nổi bật ở giữa: biểu tượng trong vòng tròn nhô lên (kiểu nút Home). */
  featuredKey?: K
}

/** Thanh tab nổi kiểu iOS cho điện thoại: nền trắng, bo tròn, tab đang chọn có nền dạng viên thuốc. */
export function FloatingTabBar<K extends string>({
  items,
  activeKey,
  onChange,
  ariaLabel = 'Điều hướng',
  featuredKey,
}: Props<K>) {
  return (
    <nav className="floating-tabbar" aria-label={ariaLabel}>
      {items.map((item) => {
        const active = item.key === activeKey
        const badge = item.badge && item.badge > 0 ? (item.badge > 99 ? '99+' : String(item.badge)) : null
        return (
          <button
            key={item.key}
            type="button"
            className={[
              'floating-tabbar__item',
              active ? 'floating-tabbar__item--active' : '',
              item.key === featuredKey ? 'floating-tabbar__item--featured' : '',
            ]
              .filter(Boolean)
              .join(' ')}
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
