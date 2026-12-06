import { Pagination } from 'antd'
import type { Key, ReactNode } from 'react'
import { EmptyState } from '@/components/data-display/EmptyState'
import { LoadingState } from '@/components/feedback/LoadingState'

export interface ResponsiveTableCardListProps<T> {
  items: readonly T[]
  loading?: boolean
  getKey: (item: T, index: number) => Key
  renderItem: (item: T, index: number) => ReactNode
  currentPage?: number
  pageSize?: number
  totalItems?: number
  onPageChange?: (page: number, pageSize: number) => void
}

/**
 * Danh sách thẻ phân trang đơn giản dùng cho các bảng tuỳ biến khi hiển thị trên điện thoại (< 768px).
 */
export function ResponsiveTableCardList<T>({
  items,
  loading,
  getKey,
  renderItem,
  currentPage = 0,
  pageSize = 20,
  totalItems,
  onPageChange,
}: ResponsiveTableCardListProps<T>) {
  if (loading && items.length === 0) {
    return <LoadingState />
  }
  if (items.length === 0) {
    return <EmptyState />
  }

  return (
    <div>
      <div className="mobile-record-list">
        {items.map((item, idx) => (
          <div key={getKey(item, idx)}>{renderItem(item, idx)}</div>
        ))}
      </div>

      {totalItems !== undefined && totalItems > pageSize && (
        <div style={{ marginTop: 14, display: 'flex', justifyContent: 'center' }}>
          <Pagination
            simple
            current={currentPage + 1}
            pageSize={pageSize}
            total={totalItems}
            onChange={(p, s) => onPageChange?.(p, s)}
          />
        </div>
      )}
    </div>
  )
}
