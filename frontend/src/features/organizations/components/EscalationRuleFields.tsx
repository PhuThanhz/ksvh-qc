import { RiseOutlined } from '@ant-design/icons'
import { Switch } from 'antd'
import { useState } from 'react'
import { useWatch, type Control, type UseFormSetValue } from 'react-hook-form'
import { FormNumber } from '@/components/data-entry/FormNumber'
import { FormSection } from '@/components/data-entry/FormSection'
import { useCurrentEscalationRule } from '@/features/organizations/hooks/useCurrentEscalationRule'
import type { OrgUnitFormValues } from '@/features/organizations/schemas/organization.schema'

interface Props {
  control: Control<OrgUnitFormValues>
  setValue: UseFormSetValue<OrgUnitFormValues>
}

const RULE_FIELDS = ['escalationThreshold', 'escalationStep', 'escalationResetMonths'] as const

/** Ô trống cho biết luôn số đang áp dụng theo quy tắc chung. */
const commonHint = (value?: number) => (value == null ? 'Nhập số' : `Chung: ${value}`)

/** Quy tắc nâng mức riêng của nhà hàng: đa số dùng quy tắc chung nên chỉ mở ô nhập khi bật. */
export function EscalationRuleFields({ control, setValue }: Props) {
  const rule = useCurrentEscalationRule()
  const values = useWatch({ control, name: RULE_FIELDS })
  const [opened, setOpened] = useState(false)
  const custom = opened || values.some((v) => v !== null)

  const toggle = (on: boolean) => {
    setOpened(on)
    if (!on) RULE_FIELDS.forEach((name) => setValue(name, null, { shouldDirty: true, shouldValidate: true }))
  }

  return (
    <FormSection hint={custom ? 'Ô để trống sẽ dùng số của quy tắc chung.' : undefined}>
      <label className="rule-switch">
        <span className="field-tile" aria-hidden="true"><RiseOutlined /></span>
        <span className="rule-switch__text">
          <strong>Quy tắc nâng mức riêng khi tái phạm</strong>
          <span>{custom ? 'Chỉ áp dụng cho nhà hàng này' : 'Đang theo quy tắc chung của hệ thống'}</span>
        </span>
        <Switch checked={custom} onChange={toggle} aria-label="Dùng quy tắc nâng mức riêng" />
      </label>
      {custom && (
        <div className="sheet-cols sheet-cols--3 rule-fields">
          <FormNumber control={control} name="escalationThreshold" label="Bắt đầu nâng từ" min={2} max={50} precision={0} placeholder={commonHint(rule?.thresholdCount)} suffix="lần" />
          <FormNumber control={control} name="escalationStep" label="Mỗi lần nâng thêm" min={1} max={4} precision={0} placeholder={commonHint(rule?.stepIncrease)} suffix="bậc" />
          <FormNumber control={control} name="escalationResetMonths" label="Đếm lại từ đầu sau" min={1} max={24} precision={0} placeholder={commonHint(rule?.resetPeriodMonths)} suffix="tháng" />
        </div>
      )}
    </FormSection>
  )
}
