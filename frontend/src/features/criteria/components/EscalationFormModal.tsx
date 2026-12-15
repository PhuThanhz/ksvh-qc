import { zodResolver } from '@hookform/resolvers/zod'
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
import type { EscalationRule } from '@/features/criteria/criteria.types'
import { useCreateEscalation } from '@/features/criteria/hooks/useRiskConfig'
import { escalationSchema, type EscalationFormValues } from '@/features/criteria/schemas/criteria.schema'
import { applyFieldErrors, getErrorMessage } from '@/lib/http'

export interface EscalationFormModalProps {
  open: boolean
  /** Phiên bản đang áp dụng để điền sẵn. */
  current?: EscalationRule
  onClose: () => void
}

/** Thêm phiên bản quy tắc nâng mức chung. */
export function EscalationFormModal({ open, current, onClose }: EscalationFormModalProps) {
  const notify = useNotify()
  const create = useCreateEscalation()
  const { control, handleSubmit, reset, setError } = useForm<EscalationFormValues>({
    resolver: zodResolver(escalationSchema),
  })

  useEffect(() => {
    if (!open) return
    reset({
      thresholdCount: current?.thresholdCount ?? 3,
      stepIncrease: current?.stepIncrease ?? 1,
      maxImpact: current?.maxImpact ?? 5,
      resetPeriodMonths: current?.resetPeriodMonths ?? 6,
      effectiveFrom: dayjs().format('YYYY-MM-DD'),
      note: '',
    })
  }, [open, current, reset])

  const onSubmit = handleSubmit((v) =>
    create.mutate(
      { ...v, note: v.note || undefined },
      {
        onSuccess: () => {
          notify.success('Đã lưu quy tắc nâng / hạ mức mới')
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
      title="Thay đổi quy tắc nâng / hạ mức"
      okText="Lưu"
      confirmLoading={create.isPending}
      onOk={() => void onSubmit()}
      onCancel={onClose}
    >
      <SheetForm onSubmit={() => void onSubmit()}>
        <FormSection title="Nâng mức">
          <FormNumber control={control} name="thresholdCount" label="Ngưỡng tái phạm" required min={2} max={50} precision={0} suffix="lần trong kỳ" />
          <FormNumber control={control} name="stepIncrease" label="Số bậc nâng" required min={1} max={4} precision={0} suffix="bậc" />
          <FormNumber control={control} name="maxImpact" label="Mức ảnh hưởng tối đa" required min={1} max={5} precision={0} suffix="/ 5" />
        </FormSection>
        <FormSection title="Hạ mức">
          <FormNumber control={control} name="resetPeriodMonths" label="Sau khi sạch lỗi" required min={1} max={24} precision={0} suffix="tháng" />
        </FormSection>
        <FormSection title="Áp dụng" hint="Lỗi phát sinh trước ngày này vẫn tính theo quy tắc cũ.">
          <FormDatePicker control={control} name="effectiveFrom" label="Từ ngày" required disabledDate={(d) => d.isBefore(dayjs(), 'day')} />
          <FormInput control={control} name="note" label="Ghi chú" maxLength={500} />
        </FormSection>
      </SheetForm>
    </SheetModal>
  )
}
