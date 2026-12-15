import type { Control } from 'react-hook-form'
import { FormInput } from '@/components/data-entry/FormInput'
import { FormNumber } from '@/components/data-entry/FormNumber'
import { FormSection } from '@/components/data-entry/FormSection'
import { FormSelect } from '@/components/data-entry/FormSelect'
import { FormSwitch } from '@/components/data-entry/FormSwitch'
import { SheetForm } from '@/components/data-entry/SheetForm'
import { FormTextarea } from '@/components/data-entry/FormTextarea'
import { IMPACT_LEVELS } from '@/features/criteria/criteria.types'
import type { CriterionFormValues } from '@/features/criteria/schemas/criteria.schema'

const IMPACT_META: Record<number, { label: string; desc: string }> = {
  1: { label: 'Mức 1 – Rất nhẹ', desc: 'Theo dõi & nhắc nhở tại ca trực' },
  2: { label: 'Mức 2 – Nhẹ', desc: 'Khắc phục có kế hoạch (hạn 30 ngày)' },
  3: { label: 'Mức 3 – Trung bình', desc: 'Khắc phục nhanh & phòng ngừa (hạn 7 ngày)' },
  4: { label: 'Mức 4 – Nặng (ATTP / PCCC)', desc: 'Khắc phục khẩn cấp trong 24h & báo cáo lãnh đạo' },
  5: { label: 'Mức 5 – Nghiêm trọng', desc: 'Đình chỉ hạng mục vi phạm, lập biên bản tức thì' },
}

const IMPACT_OPTIONS = IMPACT_LEVELS.map((v) => ({
  value: v,
  label: IMPACT_META[v]?.label ?? `Mức ${v}`,
}))

interface CriterionSingleFieldsProps {
  control: Control<CriterionFormValues>
  groupOptions: { value: number; label: string }[]
  editing: boolean
  onSubmit: () => void
}

export function CriterionSingleFields({
  control,
  groupOptions,
  editing,
  onSubmit,
}: CriterionSingleFieldsProps) {
  return (
    <SheetForm onSubmit={onSubmit}>
      <FormSection title="Thông tin tiêu chí" hint={editing ? undefined : 'Mã được tự sinh, bạn có thể sửa lại.'}>
        <FormSelect<CriterionFormValues, number>
          control={control}
          name="groupId"
          label="Nhóm tiêu chí"
          required
          showSearch={{ optionFilterProp: 'label' }}
          placeholder="Chọn nhóm tiêu chí"
          options={groupOptions}
        />
        <FormInput
          control={control}
          name="code"
          label="Mã tiêu chí"
          required
          maxLength={30}
          placeholder="VD: TC-VS-01"
        />
        <FormNumber
          control={control}
          name="sortOrder"
          label="Thứ tự"
          required
          min={0}
          max={9999}
          precision={0}
        />
        <FormInput
          control={control}
          name="name"
          label="Nội dung"
          required
          autoFocus={!editing}
          maxLength={300}
          placeholder="VD: Nhiệt độ bảo quản tủ đông đạt chuẩn (-18°C đến -22°C)"
        />
      </FormSection>

      <FormSection title="Cách kiểm tra" hint="Khi đánh giá Không đạt, chuyên viên bắt buộc chụp ảnh hoặc video minh chứng.">
        <FormTextarea
          control={control}
          name="checkMethod"
          label="Phương pháp đánh giá"
          autoSize={{ minRows: 2, maxRows: 4 }}
          maxLength={4000}
          placeholder="VD: Dùng nhiệt kế kiểm chuẩn đo nhiệt độ trung tâm tủ đông tại 3 vị trí..."
        />
        <FormTextarea
          control={control}
          name="evidenceRequired"
          label="Bằng chứng bắt buộc"
          autoSize={{ minRows: 2, maxRows: 4 }}
          maxLength={4000}
          placeholder="VD: Chụp ảnh màn hình nhiệt kế kiểm chuẩn và tem date dán trên tủ..."
        />
      </FormSection>

      <FormSection title="Mức độ ảnh hưởng" hint="Điểm rủi ro = Mức độ ảnh hưởng × Tần suất vi phạm trong kỳ.">
        <FormSelect<CriterionFormValues, number>
          control={control}
          name="baseImpact"
          label="Mức ảnh hưởng cơ sở"
          required
          options={IMPACT_OPTIONS}
          listHeight={300}
          optionRender={(o) => (
            <>
              {o.data.label}
              <span className="option-desc">{IMPACT_META[Number(o.value)]?.desc}</span>
            </>
          )}
        />
        <FormSwitch
          control={control}
          name="active"
          label="Đang áp dụng"
        />
      </FormSection>
    </SheetForm>
  )
}
