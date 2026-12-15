import { Checkbox } from 'antd'
import { ImpactTag } from '@/features/criteria/components/ImpactTag'
import type { Criterion } from '@/features/criteria/criteria.types'

interface TemplateCriterionRowProps {
  criterion: Criterion
  checked: boolean
  otherCompany: boolean
  onToggle: (ids: readonly number[], turnOn: boolean) => void
}

/** Một tiêu chí trong mẫu phiếu: bấm chỗ nào trên dòng cũng tick được. */
export function TemplateCriterionRow({ criterion: c, checked, otherCompany, onToggle }: TemplateCriterionRowProps) {
  const notes = [!c.active && 'Đã ngưng', otherCompany && 'Khác công ty'].filter(Boolean).join(' · ')
  return (
    <Checkbox className="template-crit" checked={checked} onChange={(e) => onToggle([c.id], e.target.checked)}>
      <span className="template-crit__main">
        <span className="template-crit__name">{c.name}</span>
        <span className="template-crit__meta">
          {c.code}
          {c.checkMethod && ` · ${c.checkMethod}`}
          {notes && <em> · {notes}</em>}
        </span>
      </span>
      <ImpactTag value={c.baseImpact} />
    </Checkbox>
  )
}
