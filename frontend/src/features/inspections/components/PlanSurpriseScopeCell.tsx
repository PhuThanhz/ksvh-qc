import { DownOutlined } from '@ant-design/icons'
import { Form, Segmented, Select } from 'antd'
import { useMemo, useState } from 'react'
import { FormSection } from '@/components/data-entry/FormSection'
import { SheetForm } from '@/components/data-entry/SheetForm'
import { SheetModal } from '@/components/feedback/SheetModal'
import { SURPRISE_SCOPE_OPTIONS } from '@/features/inspections/components/surpriseScope'
import type { CriterionGroup, Template } from '@/features/criteria/criteria.types'
import { SurpriseCriteriaPicker } from '@/features/inspections/components/SurpriseCriteriaPicker'

export interface PlanSurpriseScopeCellProps {
  restaurantName?: string
  /** Chuyên đề được phép với nhà hàng (đã lọc theo công ty). */
  groups: CriterionGroup[]
  templates: Template[]
  templateId?: number | null
  topicGroupIds: number[]
  criterionIds: number[]
  onChange: (criterionIds: number[], topicGroupIds: number[], templateId?: number | null) => void
}

/**
 * Ô phạm vi kiểm tra đột xuất: Hỗ trợ chọn mẫu phiếu đột xuất có sẵn
 * HOẶC tùy biến theo từng chuyên đề / bốc chọn tiêu chí con.
 */
export function PlanSurpriseScopeCell({
  restaurantName,
  groups,
  templates,
  templateId,
  topicGroupIds,
  criterionIds,
  onChange,
}: PlanSurpriseScopeCellProps) {
  const [open, setOpen] = useState(false)
  const initialMode = templateId ? 'TEMPLATE' : 'TOPICS'
  const [mode, setMode] = useState<'TEMPLATE' | 'TOPICS'>(initialMode)
  const [selectedTplId, setSelectedTplId] = useState<number | null>(templateId ?? null)
  const [draft, setDraft] = useState<{ criterionIds: number[]; topicGroupIds: number[] }>({
    criterionIds,
    topicGroupIds,
  })

  const selectedTemplate = useMemo(
    () => templates.find((t) => t.id === (open ? selectedTplId : templateId)),
    [templates, open, selectedTplId, templateId],
  )

  const empty = !templateId && topicGroupIds.length === 0

  const openPicker = () => {
    setMode(templateId ? 'TEMPLATE' : 'TOPICS')
    setSelectedTplId(templateId ?? null)
    setDraft({ criterionIds, topicGroupIds })
    setOpen(true)
  }

  const handleOk = () => {
    if (mode === 'TEMPLATE') {
      onChange([], [], selectedTplId)
    } else {
      onChange(draft.criterionIds, draft.topicGroupIds, null)
    }
    setOpen(false)
  }

  const templateOptions = useMemo(() => {
    return templates.map((t) => {
      const isSurprise = t.inspectionType === 'SURPRISE' || t.inspectionType?.toLowerCase().includes('đột')
      return {
        value: t.id,
        label: `${isSurprise ? '[Đột xuất] ' : ''}${t.code} – ${t.name} (${t.criterionCount} tiêu chí)`,
      }
    })
  }, [templates])

  const canApply = mode === 'TEMPLATE' ? selectedTplId !== null : draft.topicGroupIds.length > 0

  return (
    <>
      <button
        type="button"
        className={`plan-scope${empty ? ' is-empty' : ''}`}
        onClick={openPicker}
        title={templateId ? selectedTemplate?.name : undefined}
      >
        {empty ? (
          <span className="plan-scope__text">Chọn mẫu hoặc chuyên đề</span>
        ) : templateId ? (
          <>
            <span className="plan-scope__kind">Mẫu</span>
            <span className="plan-scope__text">{selectedTemplate?.name ?? `Mẫu #${templateId}`}</span>
          </>
        ) : (
          <>
            <span className="plan-scope__kind plan-scope__kind--topic">Chuyên đề</span>
            <span className="plan-scope__text">
              {topicGroupIds.length} chuyên đề · {criterionIds.length > 0 ? `${criterionIds.length} tiêu chí` : 'toàn bộ tiêu chí'}
            </span>
          </>
        )}
        <DownOutlined />
      </button>

      <SheetModal
        open={open}
        width={760}
        title={`Phạm vi đột xuất${restaurantName ? ` – ${restaurantName}` : ''}`}
        okText="Áp dụng"
        okButtonProps={{ disabled: !canApply }}
        onOk={handleOk}
        onCancel={() => setOpen(false)}
      >
        <SheetForm>
          <FormSection
            hint={
              mode === 'TEMPLATE' && selectedTemplate
                ? `${selectedTemplate.criterionCount} tiêu chí · ${selectedTemplate.companyName ?? 'Dùng chung'}`
                : undefined
            }
          >
            <Form.Item label="Chọn theo">
              <Segmented<'TEMPLATE' | 'TOPICS'> value={mode} onChange={setMode} options={SURPRISE_SCOPE_OPTIONS} />
            </Form.Item>
            {mode === 'TEMPLATE' ? (
              <Form.Item label="Mẫu phiếu" required>
                <Select
                  showSearch={{ optionFilterProp: 'label' }}
                  placeholder="Chọn mẫu phiếu"
                  value={selectedTplId}
                  onChange={(val) => setSelectedTplId(val)}
                  options={templateOptions}
                />
              </Form.Item>
            ) : (
              <SurpriseCriteriaPicker
                groups={groups}
                selectedGroupIds={draft.topicGroupIds}
                selectedCriterionIds={draft.criterionIds}
                onChange={(cIds, gIds) => setDraft({ criterionIds: cIds, topicGroupIds: gIds })}
              />
            )}
          </FormSection>
        </SheetForm>
      </SheetModal>
    </>
  )
}
