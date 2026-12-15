import { CloseOutlined, ReloadOutlined } from '@ant-design/icons'
import { Flex, Tag } from 'antd'
import { useId, useState, type ReactNode } from 'react'
import { SearchInput, type SearchInputProps } from '@/components/data-entry/SearchInput'
import { usePageActionsSlot } from '@/components/layout/pageActions'

export interface FilterTagItem {
  key: string
  label: string
  onClose: () => void
}

export interface AdvancedFilterProps {
  /** Cấu hình ô tìm kiếm từ khoá */
  search?: Pick<SearchInputProps, 'value' | 'defaultValue' | 'placeholder' | 'maxWidth' | 'onSearch'>

  /** Bộ lọc nhanh luôn hiển thị hoặc nằm trong panel mở rộng */
  children?: ReactNode

  /** Bộ lọc nâng cao nằm trong panel mở rộng (nếu có) */
  advancedFilters?: ReactNode

  /** Số lượng bộ lọc đang hoạt động */
  activeCount?: number

  /** Gọi khi bấm "Đặt lại" */
  onReset?: () => void

  /** Danh sách tag hiển thị các bộ lọc đang áp dụng (có nút x để xoá nhanh) */
  activeTags?: FilterTagItem[]

  /** Nội dung phụ bên dưới thanh tìm kiếm */
  extra?: ReactNode

  /** Trạng thái mở mặc định của panel nâng cao */
  defaultExpanded?: boolean

  /** Nội dung đặt trên thanh chính, vd thanh chuyển tab trạng thái (Segmented) */
  top?: ReactNode
}

/**
 * Bộ lọc dùng chung toàn hệ thống:
 * - Một thanh liền: ô tìm kiếm và nút "Bộ lọc" nằm chung khung; nút Thêm mới (pageActions) ở góc phải cùng hàng.
 * - Bấm "Bộ lọc": thẻ điều kiện mở ra ngay bên dưới, có nút "Đặt lại".
 */
export function AdvancedFilter({
  search,
  children,
  advancedFilters,
  activeCount = 0,
  onReset,
  activeTags = [],
  extra,
  defaultExpanded = false,
  top,
}: AdvancedFilterProps) {
  const [expanded, setExpanded] = useState(defaultExpanded || activeCount > 0)
  const panelId = useId()
  const pageActions = usePageActionsSlot()
  const showReset = Boolean(onReset && activeCount > 0)
  const hasFilters = Boolean(children || advancedFilters)
  const open = hasFilters && expanded

  const resetButton = (
    <button type="button" className="filter-reset" onClick={onReset}>
      <ReloadOutlined /> Đặt lại
    </button>
  )

  return (
    <div className="advanced-filter">
      {top}
      <div className="advanced-filter__row">
        {(search || hasFilters) && (
          <div className={search ? 'filter-capsule' : 'filter-capsule filter-capsule--compact'}>
            {search && (
              <div className="filter-capsule__search">
                <SearchInput {...search} maxWidth="none" />
              </div>
            )}
            {showReset && !open && resetButton}
            {hasFilters && (
              <button
                type="button"
                className={open ? 'filter-toggle filter-toggle--open' : 'filter-toggle'}
                onClick={() => setExpanded((prev) => !prev)}
                aria-expanded={open}
                aria-controls={panelId}
              >
                {/* Ba vạch ngắn dần: biểu tượng lọc, nét mảnh đồng bộ với chữ */}
                <svg className="filter-toggle__icon" viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M2 4.5h12M4.5 8h7M6.75 11.5h2.5" />
                </svg>
                <span>Bộ lọc</span>
                {activeCount > 0 && <span className="filter-toggle__count">{activeCount}</span>}
              </button>
            )}
          </div>
        )}
        {(extra || pageActions) && (
          <Flex align="center" gap={8} wrap className="page-actions" style={{ marginInlineStart: 'auto', flexShrink: 0 }}>
            {extra}
            {pageActions}
          </Flex>
        )}
      </div>

      {open && (
        <div className="filter-panel" id={panelId}>
          <div className="filter-panel__head">
            <span className="filter-panel__title">Lọc theo</span>
            {showReset && resetButton}
          </div>
          <div className="advanced-filter__panel">
            {children}
            {advancedFilters}
          </div>
        </div>
      )}

      {/* Các điều kiện đang lọc, bấm x để bỏ từng cái */}
      {activeTags.length > 0 && (
        <div className="filter-tags">
          <span className="filter-tags__label">Đang lọc:</span>
          {activeTags.map((tag) => (
            <Tag key={tag.key} closable onClose={tag.onClose} closeIcon={<CloseOutlined />} className="filter-tags__item">
              {tag.label}
            </Tag>
          ))}
        </div>
      )}
    </div>
  )
}
