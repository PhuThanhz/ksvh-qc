import { CheckOutlined, RightOutlined } from '@ant-design/icons'
import type { ReactNode } from 'react'

interface Props {
  name: string
  ratedCount: number
  totalCount: number
  failCount: number
  collapsed: boolean
  onToggle: () => void
  onQuickPassGroup?: () => void
  children: ReactNode
}

/** Một nhóm tiêu chí thu/gọn được, tiêu đề kiểu section header iOS + nút chấm Đạt nhanh cho các câu chưa chấm. */
export function ExecutionCriteriaGroup({
  name,
  ratedCount,
  totalCount,
  failCount,
  collapsed,
  onToggle,
  onQuickPassGroup,
  children,
}: Props) {
  const unratedCount = totalCount - ratedCount
  return (
    <section>
      <div className="ios-section__bar">
        <button type="button" aria-expanded={!collapsed} onClick={onToggle} className="ios-section__header">
          <span className="ios-section__title">{name}</span>
          {failCount > 0 && <span className="ios-section__meta ios-section__meta--fail">{failCount} lỗi ·</span>}
          <span className="ios-section__meta">
            {ratedCount}/{totalCount}
          </span>
          <RightOutlined
            className="ios-section__chevron"
            style={{ transform: collapsed ? 'none' : 'rotate(90deg)' }}
          />
        </button>
        {onQuickPassGroup && unratedCount > 0 && (
          <button
            type="button"
            className="ios-section__quick-pass"
            onClick={onQuickPassGroup}
            title={`Đánh dấu ${unratedCount} tiêu chí chưa chấm trong nhóm là Đạt`}
          >
            <CheckOutlined />
            <span>Đạt {unratedCount}</span>
          </button>
        )}
      </div>
      {/* Lưới tự co giãn: 1 cột trên điện thoại, 2–3 cột trên iPad/PC khi khung đủ rộng. */}
      {!collapsed && <div className="ios-section__grid">{children}</div>}
    </section>
  )
}
