import { zodResolver } from '@hookform/resolvers/zod'
import { Button, Space } from 'antd'
import dayjs from 'dayjs'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { SheetForm } from '@/components/data-entry/SheetForm'
import { FormSection } from '@/components/data-entry/FormSection'
import { SheetModal } from '@/components/feedback/SheetModal'
import { FormDatePicker } from '@/components/data-entry/FormDatePicker'
import { FormInput } from '@/components/data-entry/FormInput'
import { FormNumber } from '@/components/data-entry/FormNumber'
import { useNotify } from '@/components/feedback/useNotify'
import { useCreateFrequency } from '@/features/criteria/hooks/useRiskConfig'
import {
  FREQUENCY_PERIOD_MAX,
  FREQUENCY_PERIOD_MIN,
  FREQUENCY_PERIOD_PRESETS,
  frequencySchema,
  type FrequencyFormValues,
} from '@/features/criteria/schemas/criteria.schema'
import { applyFieldErrors, getErrorMessage } from '@/lib/http'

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
      confirmLoading={create.isPending}
      onOk={() => void onSubmit()}
      onCancel={onClose}
    >
      <SheetForm onSubmit={() => void onSubmit()}>
        <FormSection
          title="Kỳ đếm"
          hint={`Nhập từ ${FREQUENCY_PERIOD_MIN} đến ${FREQUENCY_PERIOD_MAX} tháng, hoặc bấm chọn nhanh ${FREQUENCY_PERIOD_PRESETS.join(' / ')}. Số tháng tính lùi từ ngày phát sinh lỗi.`}
          extra={
            <Space size={0} wrap>
              {FREQUENCY_PERIOD_PRESETS.map((m) => (
                <Button key={m} type="link" size="small" onClick={() => setValue('periodMonths', m, { shouldValidate: true })}>
                  {m} tháng
                </Button>
              ))}
            </Space>
          }
        >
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
        </FormSection>
        <FormSection title="Áp dụng" hint="Ngày bắt đầu dùng con số mới. Lỗi trước ngày này vẫn tính theo kỳ cũ.">
          <FormDatePicker control={control} name="effectiveFrom" label="Từ ngày" required disabledDate={(d) => d.isBefore(dayjs(), 'day')} />
          <FormInput control={control} name="note" label="Ghi chú" maxLength={500} placeholder="VD: theo quyết định của Phòng KSVH" />
        </FormSection>
      </SheetForm>
    </SheetModal>
  )
}
