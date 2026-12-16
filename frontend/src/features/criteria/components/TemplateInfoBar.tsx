import type { Control } from 'react-hook-form'
import { FormInput } from '@/components/data-entry/FormInput'
import { FormSection } from '@/components/data-entry/FormSection'
import { FormSelect } from '@/components/data-entry/FormSelect'
import { FormSwitch } from '@/components/data-entry/FormSwitch'
import type { TemplateFormValues } from '@/features/criteria/schemas/criteria.schema'
import { foldSearchText, matchesSearch } from '@/utils/search-text'

const INSPECTION_TYPE_OPTIONS = [
  { value: 'PERIODIC', label: 'Định kỳ' },
  { value: 'SURPRISE', label: 'Đột xuất' },
]

/** label: chữ hiện trong ô khi đã chọn; code/name: hiện hai dòng trong danh sách để thấy đủ tên. */
export interface CompanyOption {
  value: number
  label: string
  code?: string
  name: string
}

interface TemplateInfoBarProps {
  control: Control<TemplateFormValues>
  editing: boolean
  companyOptions: CompanyOption[]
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
        showSearch={{ filterOption: (input, o) => !!o && matchesSearch(foldSearchText(input), o.code, o.name) }}
        options={companyOptions}
        loading={companiesLoading}
        popupMatchSelectWidth={440}
        classNames={{ popup: { root: 'company-popup' } }}
        notFoundContent="Không có công ty phù hợp"
        optionRender={(o) => (
          <div className="company-opt">
            {o.data.code && <span className="company-opt__code">{o.data.code}</span>}
            <span className="company-opt__name">{o.data.name}</span>
          </div>
        )}
        labelRender={(l) => <span title={String(l.label)}>{l.label}</span>}
      />
      <FormInput control={control} name="description" label="Ghi chú" maxLength={500} placeholder="Phạm vi áp dụng" />
      <FormSwitch control={control} name="active" label="Đang dùng" />
    </FormSection>
  )
}
