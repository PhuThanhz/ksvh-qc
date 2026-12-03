import { Col, Row, Select } from 'antd'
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
      <div
        style={{
          padding: '12px 16px',
          borderRadius: 12,
          border: '1px solid #e2e8f0',
          background: '#f8fafc',
          marginBottom: 14,
        }}
      >
        <Row gutter={12} align="middle">
          <Col xs={24} md={14}>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#334155', marginBottom: 4 }}>
              Thuộc Nhóm tiêu chí <span style={{ color: '#ef4444' }}>*</span>
            </div>
            <Select
              style={{ width: '100%' }}
              value={selectedGroupId}
              onChange={onSelectGroup}
              showSearch={{ optionFilterProp: 'label' }}
              placeholder="Chọn nhóm tiêu chí"
              options={groupOptions}
            />
          </Col>
          <Col xs={24} md={10}>
            {selectedGroup && (
              <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 18 }}>
                <span>
                  Đang có <b>{selectedGroup.criterionCount}</b> tiêu chí
                </span>
                {selectedGroup.companyName && <span> · {selectedGroup.companyName}</span>}
              </div>
            )}
          </Col>
        </Row>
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
          onEnterNext={batchEditor.focusRow}
          onAddRow={() => batchEditor.focusRow(batchEditor.items.length)}
        />
      </div>
    </div>
  )
}
