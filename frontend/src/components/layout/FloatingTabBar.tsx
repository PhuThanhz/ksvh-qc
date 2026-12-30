import { useState, type CSSProperties, type ReactNode } from 'react'

export interface FloatingTabItem<K extends string> {
  key: K
  label: string
  icon: ReactNode
  /** Biểu tượng khi đang chọn (bản đặc); bỏ trống thì dùng lại `icon`. */
  activeIcon?: ReactNode
  badge?: number
}

interface Props<K extends string> {
  items: readonly FloatingTabItem<K>[]
  activeKey: K
  onChange: (key: K) => void
  ariaLabel?: string
}

/**
 * Thanh tab nổi: điện thoại chỉ có biểu tượng (tên mục đọc qua aria-label), iPad thêm tên mục: viên chọn trượt sang mục mới ngay khi chạm, không chờ trang tải xong.
 */
export function FloatingTabBar<K extends string>({
  items,
  activeKey,
  onChange,
  ariaLabel = 'Điều hướng',
}: Props<K>) {
  // Mục vừa chạm: hiện ngay trong lúc chờ điều hướng; bỏ đi khi activeKey thật đã đổi.
  const [pressedKey, setPressedKey] = useState<K | null>(null)
  const [prevActive, setPrevActive] = useState(activeKey)
  if (prevActive !== activeKey) {
    setPrevActive(activeKey)
    setPressedKey(null)
  }
  const shownKey = pressedKey ?? activeKey
  const shownIndex = Math.max(0, items.findIndex((item) => item.key === shownKey))
  const indicatorVars = { '--tab-count': items.length, '--tab-index': shownIndex } as CSSProperties

  return (
    <nav className="floating-tabbar" aria-label={ariaLabel} style={indicatorVars}>
      <span className="floating-tabbar__indicator" aria-hidden="true">
        <span key={shownKey} className="floating-tabbar__pill" />
      </span>
      {items.map((item) => {
        const active = item.key === shownKey
        const badge = item.badge && item.badge > 0 ? (item.badge > 99 ? '99+' : String(item.badge)) : null
        return (
          <button
            key={item.key}
            type="button"
            className={[
              'floating-tabbar__item',
              active && 'floating-tabbar__item--active',
            ].filter(Boolean).join(' ')}
            aria-label={badge ? `${item.label}, ${badge} mục cần xử lý` : item.label}
            title={item.label}
            aria-current={active ? 'page' : undefined}
            onClick={() => {
              if (item.key !== activeKey) setPressedKey(item.key)
              onChange(item.key)
            }}
          >
            <span className="floating-tabbar__icon">
              <span aria-hidden="true">{active ? (item.activeIcon ?? item.icon) : item.icon}</span>
              {badge && <span className="floating-tabbar__badge">{badge}</span>}
            </span>
            <span className="floating-tabbar__label" aria-hidden="true">{item.label}</span>
          </button>
        )
      })}
    </nav>
  )
}
