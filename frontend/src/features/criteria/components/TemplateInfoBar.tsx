import type { Control } from 'react-hook-form'
import { FormInput } from '@/components/data-entry/FormInput'
import { FormSection } from '@/components/data-entry/FormSection'
import { FormSelect } from '@/components/data-entry/FormSelect'
import { FormSwitch } from '@/components/data-entry/FormSwitch'
import type { TemplateFormValues } from '@/features/criteria/schemas/criteria.schema'

const INSPECTION_TYPE_OPTIONS = [
  { value: 'PERIODIC', label: 'Định kỳ' },
  { value: 'SURPRISE', label: 'Đột xuất' },
]

interface TemplateInfoBarProps {
  control: Control<TemplateFormValues>
  editing: boolean
  companyOptions: { value: number; label: string }[]
  companiesLoading: boolean
}

export function TemplateInfoBar({
  control,
  editing,
  companyOptions,
  companiesLoading,
}: TemplateInfoBarProps) {
  return (
    <FormSection grid>
      <FormInput control={control} name="name" label="Tên mẫu phiếu" required autoFocus={!editing} maxLength={200} placeholder="VD: Mẫu kiểm tra nhà hàng" />
      <FormInput control={control} name="code" label="Mã mẫu" required maxLength={30} placeholder="Tự động sinh" />
      <FormSelect control={control} name="inspectionType" label="Loại kiểm tra" options={INSPECTION_TYPE_OPTIONS} placeholder="Chọn loại" />
      <FormSelect
        control={control}
        name="companyId"
        label="Công ty áp dụng"
        placeholder="Dùng chung"
        allowClear
        showSearch={{ optionFilterProp: 'label' }}
        options={companyOptions}
        loading={companiesLoading}
      />
      <FormInput control={control} name="description" label="Ghi chú" maxLength={500} placeholder="Phạm vi áp dụng" />
      <FormSwitch control={control} name="active" label="Đang dùng" />
    </FormSection>
  )
}
