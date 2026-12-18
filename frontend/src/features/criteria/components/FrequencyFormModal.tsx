import { zodResolver } from '@hookform/resolvers/zod'
import { Form } from 'antd'
import dayjs from 'dayjs'
import { useEffect } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { SheetModal } from '@/components/feedback/SheetModal'
import { FormDatePicker } from '@/components/data-entry/FormDatePicker'
import { FormInput } from '@/components/data-entry/FormInput'
import { FormNumber } from '@/components/data-entry/FormNumber'
import { useNotify } from '@/components/feedback/useNotify'
import { useCreateFrequency } from '@/features/criteria/hooks/useRiskConfig'
import {
  FREQUENCY_PERIOD_MAX,
  FREQUENCY_PERIOD_MIN,
  frequencySchema,
  type FrequencyFormValues,
} from '@/features/criteria/schemas/criteria.schema'
import { applyFieldErrors, getErrorMessage } from '@/lib/http'

const QUICK_PRESETS = [3, 6, 12, 18, 24] as const

export interface FrequencyFormModalProps {
  open: boolean
  currentMonths?: number
  onClose: () => void
}

/** Đổi kỳ đếm tần suất: tạo phiên bản mới có ngày áp dụng. */
export function FrequencyFormModal({ open, currentMonths, onClose }: FrequencyFormModalProps) {
  const notify = useNotify()
  const create = useCreateFrequency()
  const { control, handleSubmit, reset, setError, setValue } = useForm<FrequencyFormValues>({
    resolver: zodResolver(frequencySchema),
  })
  const periodMonths = useWatch({ control, name: 'periodMonths' })

  useEffect(() => {
    if (open) reset({ periodMonths: currentMonths ?? 6, effectiveFrom: dayjs().format('YYYY-MM-DD'), note: '' })
  }, [open, currentMonths, reset])

  const onSubmit = handleSubmit((v) =>
    create.mutate(
      { ...v, note: v.note || undefined },
      {
        onSuccess: () => {
          notify.success('Đã lưu kỳ đếm tần suất mới')
          onClose()
        },
        onError: (err) => {
          if (!applyFieldErrors(err, setError)) notify.error(getErrorMessage(err))
        },
      },
    ),
  )

  return (
    <SheetModal
      open={open}
      title="Thay đổi kỳ đếm tần suất"
      okText="Lưu"
      width={540}
      confirmLoading={create.isPending}
      onOk={() => void onSubmit()}
      onCancel={onClose}
    >
      <Form layout="vertical" className="criterion-form" onFinish={() => void onSubmit()}>
        <div className="criterion-form__card">
          <div className="criterion-form__section-title">Kỳ đếm tần suất</div>

          <div className="freq-presets" role="radiogroup" aria-label="Chọn nhanh kỳ đếm">
            {QUICK_PRESETS.map((m) => {
              const selected = periodMonths === m
              return (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className={`freq-presets__btn${selected ? ' is-selected' : ''}`}
                  onClick={() => setValue('periodMonths', m, { shouldValidate: true })}
                >
                  {m} tháng
                </button>
              )
            })}
          </div>

          <div className="freq-number-row">
            <FormNumber
              control={control}
              name="periodMonths"
              label="Số tháng"
              required
              min={FREQUENCY_PERIOD_MIN}
              max={FREQUENCY_PERIOD_MAX}
              precision={0}
              suffix="tháng"
            />
          </div>
          <div className="freq-hint">
            Nhập từ {FREQUENCY_PERIOD_MIN} đến {FREQUENCY_PERIOD_MAX} tháng. Kỳ đếm tính lùi từ ngày phát sinh lỗi.
          </div>
        </div>

        <div className="criterion-form__card">
          <div className="criterion-form__section-title">Hiệu lực áp dụng</div>
          <FormDatePicker
            control={control}
            name="effectiveFrom"
            label="Từ ngày"
            required
            disabledDate={(d) => d.isBefore(dayjs(), 'day')}
          />
          <FormInput
            control={control}
            name="note"
            label="Ghi chú"
            maxLength={500}
            placeholder="VD: Theo quyết định của Phòng KSVH"
          />
          <div className="freq-hint">
            Ngày bắt đầu áp dụng kỳ đếm mới. Lỗi phát sinh trước ngày này vẫn tính theo kỳ cũ.
          </div>
        </div>
      </Form>
    </SheetModal>
  )
}
