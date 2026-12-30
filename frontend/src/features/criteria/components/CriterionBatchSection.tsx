import { Select } from 'antd'
import { useState } from 'react'
import { BatchCriterionList } from '@/features/criteria/components/BatchCriterionList'
import { BatchPasteBox } from '@/features/criteria/components/BatchPasteBox'
import { BatchToolbar } from '@/features/criteria/components/BatchToolbar'
import type { CriterionGroup } from '@/features/criteria/criteria.types'
import type { useBatchCriterionEditor } from '@/features/criteria/hooks/useBatchCriterionEditor'

interface CriterionBatchSectionProps {
  selectedGroupId: number | null
  selectedGroup?: CriterionGroup
  groupOptions: { value: number; label: string }[]
  onSelectGroup: (groupId: number) => void
  batchEditor: ReturnType<typeof useBatchCriterionEditor>
}

export function CriterionBatchSection({
  selectedGroupId,
  selectedGroup,
  groupOptions,
  onSelectGroup,
  batchEditor,
}: CriterionBatchSectionProps) {
  const [pasteOpen, setPasteOpen] = useState(false)
  const [pasteText, setPasteText] = useState('')

  return (
    <div>
      <div className="batch-group">
        <label className="batch-group__label" htmlFor="batch-group-select">Nhóm tiêu chí <b>*</b></label>
            <Select
              id="batch-group-select"
              className="batch-group__select"
              value={selectedGroupId}
              onChange={onSelectGroup}
              showSearch={{ optionFilterProp: 'label' }}
              placeholder="Chọn nhóm tiêu chí"
              options={groupOptions}
            />
            {selectedGroup && (
              <span className="batch-group__note">Đang có {selectedGroup.criterionCount} tiêu chí</span>
            )}
      </div>

      <div className="batch-drawer">
        <BatchToolbar
          count={batchEditor.filledCount}
          pasteOpen={pasteOpen}
          onTogglePaste={() => setPasteOpen((v) => !v)}
          onApplyImpact={batchEditor.applyImpact}
          onClearEmpty={batchEditor.clearEmpty}
        />
        {pasteOpen && (
          <BatchPasteBox
            pasteText={pasteText}
            onChangeText={setPasteText}
            onClose={() => setPasteOpen(false)}
            onApply={(pasteMode) => {
              batchEditor.applyPaste(pasteText, pasteMode)
              setPasteText('')
              setPasteOpen(false)
            }}
          />
        )}
        <BatchCriterionList
          items={batchEditor.items}
          onUpdateItem={batchEditor.update}
          onRemoveItem={batchEditor.remove}
          onEnterNext={(i) => batchEditor.focusRow(i + 1)}
          onAddRow={() => batchEditor.focusRow(batchEditor.items.length)}
        />
      </div>
    </div>
  )
}
