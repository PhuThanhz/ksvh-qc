import { Form, Segmented, Select } from 'antd'
import { useState } from 'react'
import { FormSection } from '@/components/data-entry/FormSection'
import { SURPRISE_SCOPE_OPTIONS } from './surpriseScope'
import { SurpriseCriteriaPicker } from './SurpriseCriteriaPicker'
import { VerificationCandidateSelector } from './VerificationCandidateSelector'
import type { CriterionGroup, Template } from '@/features/criteria/criteria.types'
import type { InspectionKind } from '../inspection.types'
import type { OrgUnit } from '@/features/organizations/organizations.types'

export interface InspectionScopeSelectorProps {
  kind: InspectionKind
  selectedRestaurant?: OrgUnit
  restaurantId?: number
  filteredTemplates: Template[]
  filteredGroups: CriterionGroup[]
  findingIds?: number[]
  onChangeFindingIds: (ids: number[]) => void
  topicGroupIds?: number[]
  criterionIds?: number[]
  onChangeSurpriseScope?: (criterionIds: number[], topicGroupIds: number[]) => void
}

export function InspectionScopeSelector({
  kind,
  selectedRestaurant,
  restaurantId,
  filteredTemplates,
  filteredGroups,
  findingIds,
  onChangeFindingIds,
  topicGroupIds,
  criterionIds,
  onChangeSurpriseScope,
}: InspectionScopeSelectorProps) {
  const [surpriseMode, setSurpriseMode] = useState<'TEMPLATE' | 'TOPICS'>('TOPICS')

  const changeSurpriseMode = (mode: 'TEMPLATE' | 'TOPICS') => {
    setSurpriseMode(mode)
    // Server ưu tiên tiêu chí lẻ hơn mẫu phiếu → chuyển sang mẫu thì phải bỏ các tiêu chí đã tick
    if (mode === 'TEMPLATE') onChangeSurpriseScope?.([], [])
  }

  if (kind === 'VERIFICATION') {
    return (
      <FormSection title="Lỗi cần nghiệm thu">
        <Form.Item name="findingIds" noStyle>
          <VerificationCandidateSelector restaurantId={restaurantId} value={findingIds} onChange={onChangeFindingIds} />
        </Form.Item>
      </FormSection>
    )
  }

  const isPeriodic = kind === 'PERIODIC'
  const byTemplate = isPeriodic || surpriseMode === 'TEMPLATE'
  return (
    <FormSection
      title="Nội dung kiểm tra"
      hint={byTemplate && selectedRestaurant?.companyName ? `Chỉ hiện mẫu áp dụng cho ${selectedRestaurant.companyName}.` : undefined}
    >
      {!isPeriodic && (
        <Form.Item label="Chọn theo">
          <Segmented<'TEMPLATE' | 'TOPICS'> value={surpriseMode} onChange={changeSurpriseMode} options={SURPRISE_SCOPE_OPTIONS} />
        </Form.Item>
      )}
      {byTemplate ? (
        <Form.Item name="templateId" label="Mẫu phiếu" rules={[{ required: true, message: 'Vui lòng chọn mẫu phiếu kiểm tra' }]}>
          <Select
            showSearch={{ optionFilterProp: 'label' }}
            placeholder={selectedRestaurant || !isPeriodic ? 'Chọn mẫu phiếu' : 'Chọn nhà hàng trước'}
            options={filteredTemplates.map((t) => {
              const isSurprise = t.inspectionType === 'SURPRISE' || t.inspectionType?.toLowerCase().includes('đột')
              return {
                value: t.id,
                label: `${!isPeriodic && isSurprise ? '[Đột xuất] ' : ''}${t.code} - ${t.name} (${t.criterionCount} tiêu chí)`,
              }
            })}
          />
        </Form.Item>
      ) : (
        <SurpriseCriteriaPicker
          groups={filteredGroups}
          selectedGroupIds={topicGroupIds}
          selectedCriterionIds={criterionIds}
          onChange={(cIds, gIds) => onChangeSurpriseScope?.(cIds, gIds)}
        />
      )}
    </FormSection>
  )
}
