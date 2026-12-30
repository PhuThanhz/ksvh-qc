import { CheckCircleFilled, RightOutlined } from '@ant-design/icons'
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

/** Một nhóm tiêu chí là một thẻ gập được. Nút chấm nhanh nằm cuối nhóm: xem hết các câu rồi mới bấm. */
export function ExecutionCriteriaGroup({ name, ratedCount, totalCount, failCount, collapsed, onToggle, onQuickPassGroup, children }: Props) {
  const unratedCount = totalCount - ratedCount
  return (
    <section className="ios-section">
      <button type="button" aria-expanded={!collapsed} onClick={onToggle} className="ios-section__header">
        <span className="ios-section__title">{name}</span>
        {failCount > 0 && <span className="ios-section__meta ios-section__meta--fail">{failCount} lỗi</span>}
        {unratedCount === 0
          ? <CheckCircleFilled className="ios-section__done" aria-label="Đã chấm xong" />
          : <span className="ios-section__meta">{ratedCount}/{totalCount}</span>}
        <RightOutlined className="ios-section__chevron" aria-hidden />
      </button>
      {!collapsed && children}
      {!collapsed && onQuickPassGroup && unratedCount > 0 && (
        <button type="button" className="ios-section__quick-pass" onClick={onQuickPassGroup}>
          {ratedCount === 0 ? `Chấm Đạt cả ${totalCount} câu` : `Chấm Đạt ${unratedCount} câu còn lại`}
        </button>
      )}
    </section>
  )
}
