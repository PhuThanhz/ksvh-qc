import { Select } from 'antd'
import React from 'react'
import { BatchCriterionList } from '@/features/criteria/components/BatchCriterionList'
import { BatchPasteBox } from '@/features/criteria/components/BatchPasteBox'
import { BatchToolbar } from '@/features/criteria/components/BatchToolbar'
import type { CriterionGroup } from '@/features/criteria/criteria.types'
import type { useBatchCriterionEditor } from '@/features/criteria/hooks/useBatchCriterionEditor'

export interface CriterionBatchPaneProps {
  selectedGroupId: number | null
  selectedGroup?: CriterionGroup
  groupOptions: { value: number; label: string }[]
  onSelectGroup: (val: number) => void
  batchEditor: ReturnType<typeof useBatchCriterionEditor>
  pasteOpen: boolean
  onTogglePaste: () => void
  onClosePaste: () => void
  pasteText: string
  onChangePasteText: (val: string) => void
}

export const CriterionBatchPane = React.memo(function CriterionBatchPane({
  selectedGroupId,
  selectedGroup,
  groupOptions,
  onSelectGroup,
  batchEditor,
  pasteOpen,
  onTogglePaste,
  onClosePaste,
  pasteText,
  onChangePasteText,
}: CriterionBatchPaneProps) {
  return (
    <div>
      <div className="drawer-form-card" style={{ marginBottom: 14 }}>
        <div className="drawer-form-card__header">
          <span className="drawer-form-card__badge drawer-form-card__badge--blue">
            Chọn nhóm tiêu chí áp dụng
          </span>
          {selectedGroup && (
            <span className="drawer-form-card__hint">
              Đang có <b>{selectedGroup.criterionCount}</b> tiêu chí {selectedGroup.companyName ? `· ${selectedGroup.companyName}` : ''}
            </span>
          )}
        </div>
        <div className="drawer-form-card__body" style={{ padding: '14px 18px 14px' }}>
          <Select
            style={{ width: '100%' }}
            value={selectedGroupId}
            onChange={onSelectGroup}
            showSearch={{ optionFilterProp: 'label' }}
            placeholder="Chọn nhóm tiêu chí tiếp nhận"
            options={groupOptions}
          />
        </div>
      </div>

      <div className="batch-drawer">
        <BatchToolbar
          count={batchEditor.filledCount}
          pasteOpen={pasteOpen}
          onTogglePaste={onTogglePaste}
          onApplyImpact={batchEditor.applyImpact}
          onClearEmpty={batchEditor.clearEmpty}
        />
        {pasteOpen && (
          <BatchPasteBox
            pasteText={pasteText}
            onChangeText={onChangePasteText}
            onClose={onClosePaste}
            onApply={(pasteMode) => {
              batchEditor.applyPaste(pasteText, pasteMode)
              onChangePasteText('')
              onClosePaste()
            }}
          />
        )}
        <BatchCriterionList
          items={batchEditor.items}
          onUpdateItem={batchEditor.update}
          onRemoveItem={batchEditor.remove}
          onEnterNext={batchEditor.focusRow}
          onAddRow={() => batchEditor.focusRow(batchEditor.items.length)}
        />
      </div>
    </div>
  )
})
