import { Form, Switch } from 'antd'
import { Controller, type Control } from 'react-hook-form'
import { FormInput } from '@/components/data-entry/FormInput'
import { FormNumber } from '@/components/data-entry/FormNumber'
import { FormSelect } from '@/components/data-entry/FormSelect'
import { FormTextarea } from '@/components/data-entry/FormTextarea'
import { IMPACT_LEVELS } from '@/features/criteria/criteria.types'
import type { CriterionFormValues } from '@/features/criteria/schemas/criteria.schema'

const IMPACT_META: Record<number, { short: string; label: string; desc: string; tone: string }> = {
  1: { short: 'Rất nhẹ', label: 'Mức 1 – Rất nhẹ', desc: 'Theo dõi & nhắc nhở tại ca trực', tone: 'm1' },
  2: { short: 'Nhẹ', label: 'Mức 2 – Nhẹ', desc: 'Khắc phục có kế hoạch', tone: 'm2' },
  3: { short: 'Trung bình', label: 'Mức 3 – Trung bình', desc: 'Khắc phục nhanh & phòng ngừa', tone: 'm3' },
  4: { short: 'Nặng', label: 'Mức 4 – Nặng (ATTP / PCCC)', desc: 'Khắc phục khẩn cấp & báo cáo lãnh đạo', tone: 'm4' },
  5: { short: 'Nghiêm trọng', label: 'Mức 5 – Nghiêm trọng', desc: 'Đình chỉ hạng mục vi phạm, lập biên bản tức thì', tone: 'm5' },
}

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
    <Form
      layout="vertical"
      className="criterion-form criterion-form--2col"
      onFinish={onSubmit}
    >
      <div className="criterion-form__col">
        <div className="criterion-form__card">
          <div className="criterion-form__section-title">Thông tin cơ bản</div>

          <FormSelect<CriterionFormValues, number>
            control={control}
            name="groupId"
            label="Nhóm tiêu chí"
            required
            showSearch={{ optionFilterProp: 'label' }}
            placeholder="Chọn nhóm tiêu chí"
            options={groupOptions}
          />

          <div className="criterion-form__grid-code">
            <FormInput
              control={control}
              name="code"
              label="Mã tiêu chí"
              required
              maxLength={30}
              placeholder="VD: TC-VS-01"
              extra={editing ? undefined : 'Tự sinh theo nhóm, có thể sửa lại'}
            />
            <FormNumber
              control={control}
              name="sortOrder"
              label="Thứ tự hiển thị"
              required
              min={0}
              max={9999}
              precision={0}
            />
          </div>

          <FormTextarea
            control={control}
            name="name"
            label="Nội dung tiêu chí"
            required
            autoFocus={!editing}
            autoSize={{ minRows: 3, maxRows: 5 }}
            maxLength={300}
            placeholder="VD: Nhiệt độ bảo quản tủ đông đạt chuẩn (-18°C đến -22°C)"
          />
        </div>

        <div className="criterion-form__card">
          <div className="criterion-form__section-title">Mức độ ảnh hưởng cơ sở</div>
          <Controller
            control={control}
            name="baseImpact"
            render={({ field, fieldState }) => {
              const current = Number(field.value) || 2
              const meta = IMPACT_META[current] ?? IMPACT_META[2]!
              return (
                <div>
                  <div className="impact-picker" role="radiogroup" aria-label="Mức ảnh hưởng cơ sở">
                    {IMPACT_LEVELS.map((level) => {
                      const info = IMPACT_META[level]!
                      const selected = current === level
                      return (
                        <button
                          key={level}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          className={`impact-pill impact-pill--${info.tone}${selected ? ' is-selected' : ''}`}
                          onClick={() => field.onChange(level)}
                        >
                          <span className="impact-pill__code">M{level}</span>
                          <span className="impact-pill__name">{info.short}</span>
                        </button>
                      )
                    })}
                  </div>
                  <div className={`impact-picker__detail impact-picker__detail--${meta.tone}`}>
                    <strong>{meta.label}</strong> · {meta.desc}
                  </div>
                  {fieldState.error?.message && (
                    <div className="impact-picker__error">{fieldState.error.message}</div>
                  )}
                </div>
              )
            }}
          />
        </div>
      </div>

      <div className="criterion-form__col">
        <div className="criterion-form__card">
          <div className="criterion-form__section-title">Hướng dẫn kiểm tra hiện trường</div>
          <FormTextarea
            control={control}
            name="checkMethod"
            label="Phương pháp đánh giá"
            autoSize={{ minRows: 4, maxRows: 7 }}
            maxLength={4000}
            placeholder="VD: Dùng nhiệt kế kiểm chuẩn đo nhiệt độ trung tâm tủ đông tại 3 vị trí..."
          />
          <FormTextarea
            control={control}
            name="evidenceRequired"
            label="Bằng chứng bắt buộc"
            autoSize={{ minRows: 5, maxRows: 7 }}
            maxLength={4000}
            placeholder="VD: Chụp ảnh màn hình nhiệt kế kiểm chuẩn và tem date dán trên tủ..."
          />
        </div>

        <div className="criterion-form__card">
          <div className="criterion-form__section-title">Trạng thái</div>
          <Controller
            control={control}
            name="active"
            render={({ field }) => (
              <div className="criterion-form__status-row criterion-form__status-row--plain">
                <div>
                  <div className="criterion-form__status-title">Đang áp dụng</div>
                  <div className="criterion-form__status-sub">Hiển thị khi tạo mẫu phiếu và chấm điểm hiện trường</div>
                </div>
                <Switch checked={Boolean(field.value)} onChange={field.onChange} />
              </div>
            )}
          />
        </div>
      </div>
    </Form>
  )
}
