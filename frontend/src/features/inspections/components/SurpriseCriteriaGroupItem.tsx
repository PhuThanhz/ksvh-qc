import { RightOutlined } from '@ant-design/icons'
import { Checkbox } from 'antd'
import { ImpactTag } from '@/features/criteria/components/ImpactTag'
import type { Criterion, CriterionGroup } from '@/features/criteria/criteria.types'

interface SurpriseCriteriaGroupItemProps {
  group: CriterionGroup
  allGroupCriteria: Criterion[]
  visibleCriteria: Criterion[]
  selectedSet: Set<number>
  isExpanded: boolean
  hasKeyword: boolean
  onToggleExpand: () => void
  onToggleGroup: (checkAll: boolean) => void
  onToggleCriterion: (criterionId: number) => void
}

export function SurpriseCriteriaGroupItem({
  group,
  allGroupCriteria,
  visibleCriteria,
  selectedSet,
  isExpanded,
  hasKeyword,
  onToggleExpand,
  onToggleGroup,
  onToggleCriterion,
}: SurpriseCriteriaGroupItemProps) {
  const selectedInGroup = allGroupCriteria.filter((c) => selectedSet.has(c.id)).length
  const allChecked = allGroupCriteria.length > 0 && selectedInGroup === allGroupCriteria.length
  const indeterminate = selectedInGroup > 0 && selectedInGroup < allGroupCriteria.length

  return (
    <div className="surprise-group">
      <div className="surprise-group__head" onClick={onToggleExpand}>
        <Checkbox
          checked={allChecked}
          indeterminate={indeterminate}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => onToggleGroup(e.target.checked)}
        />
        <span className="surprise-group__name">{group.name}</span>
        <span className="template-group__count">{selectedInGroup}/{allGroupCriteria.length}</span>
        <RightOutlined rotate={isExpanded ? 90 : 0} />
      </div>

      {isExpanded && visibleCriteria.length === 0 && (
        <div className="surprise-group__empty">{hasKeyword ? 'Không có tiêu chí nào khớp' : 'Nhóm này chưa có tiêu chí'}</div>
      )}
      {isExpanded &&
        visibleCriteria.map((c) => (
          <div key={c.id} className="surprise-group__item" onClick={() => onToggleCriterion(c.id)}>
            <Checkbox checked={selectedSet.has(c.id)} onChange={() => onToggleCriterion(c.id)} onClick={(e) => e.stopPropagation()} />
            <div className="surprise-group__name">
              {c.name}
              <small>{c.code}{c.checkMethod ? ` · ${c.checkMethod}` : ''}</small>
            </div>
            <ImpactTag value={c.baseImpact} />
          </div>
        ))}
    </div>
  )
}
