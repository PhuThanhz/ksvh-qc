import { PlusCircleOutlined, UnorderedListOutlined } from '@ant-design/icons'
import React from 'react'

export interface CriterionModeTabsProps {
  mode: 'single' | 'batch'
  onChange: (mode: 'single' | 'batch') => void
}

export const CriterionModeTabs = React.memo(function CriterionModeTabs({
  mode,
  onChange,
}: CriterionModeTabsProps) {
  return (
    <div className="criterion-mode-tabs" role="tablist" aria-label="Chế độ thêm tiêu chí">
      <button
        type="button"
        role="tab"
        aria-selected={mode === 'single'}
        className={`criterion-mode-tab ${mode === 'single' ? 'criterion-mode-tab--active-single' : ''}`}
        onClick={() => onChange('single')}
      >
        <span className="criterion-mode-tab__icon criterion-mode-tab__icon--single">
          <PlusCircleOutlined />
        </span>
        <div className="criterion-mode-tab__text">
          <span className="criterion-mode-tab__title">Thêm từng tiêu chí</span>
          <span className="criterion-mode-tab__subtitle">Nhập đầy đủ thông tin chi tiết</span>
        </div>
      </button>

      <button
        type="button"
        role="tab"
        aria-selected={mode === 'batch'}
        className={`criterion-mode-tab ${mode === 'batch' ? 'criterion-mode-tab--active-batch' : ''}`}
        onClick={() => onChange('batch')}
      >
        <span className="criterion-mode-tab__icon criterion-mode-tab__icon--batch">
          <UnorderedListOutlined />
        </span>
        <div className="criterion-mode-tab__text">
          <span className="criterion-mode-tab__title">Thêm nhiều tiêu chí</span>
          <span className="criterion-mode-tab__subtitle">Hàng loạt / dán từ Excel</span>
        </div>
      </button>
    </div>
  )
})
