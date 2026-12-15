import { Tabs } from 'antd'
import { memo, useMemo, type ReactNode } from 'react'
import { CountBadge } from '@/components/data-display/CountBadge'

const MAX_COUNT = 999

export interface ViewTabItem {
  key: string
  label: ReactNode
  icon?: ReactNode
  /** Số đếm: huy hiệu đỏ ở góc trên bên phải của tab (bỏ trống hoặc 0 = không hiện). */
  count?: number
}

export interface ViewTabsProps {
  items: ViewTabItem[]
  activeKey: string
  onChange: (key: string) => void
}

/**
 * Thanh tab chuyển chế độ xem của danh sách (theo trạng thái, theo loại…).
 * Chuẩn toàn hệ thống: đặt ngay dưới thanh tìm kiếm / bộ lọc, ngay trên bảng; không khung bao.
 * Được memoize để tránh tái tạo danh sách tab khi các bộ lọc khác thay đổi.
 */
export const ViewTabs = memo(function ViewTabs({ items, activeKey, onChange }: ViewTabsProps) {
  const tabItems = useMemo(
    () =>
      items.map((t) => ({
        key: t.key,
        icon: t.icon,
        label: (
          <span className="view-tabs__label">
            <span>{t.label}</span>
            <CountBadge count={t.count} max={MAX_COUNT} />
          </span>
        ),
      })),
    [items],
  )

  return (
    <Tabs
      className="tabs-plain view-tabs"
      activeKey={activeKey}
      onChange={onChange}
      items={tabItems}
    />
  )
})
