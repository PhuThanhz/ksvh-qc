import { zodResolver } from '@hookform/resolvers/zod'
import { Alert } from 'antd'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { SheetForm } from '@/components/data-entry/SheetForm'
import { FormSection } from '@/components/data-entry/FormSection'
import { SheetModal } from '@/components/feedback/SheetModal'
import { FormInput } from '@/components/data-entry/FormInput'
import { useUpdatePhone } from '@/features/profile/hooks/useProfile'
import { phoneSchema, type PhoneValues } from '@/features/profile/schemas/profile.schema'
import { useNotify } from '@/hooks/useNotify'
import { getErrorMessage } from '@/lib/http'

export interface PhoneEditModalProps {
  open: boolean
  onClose: () => void
  currentPhone?: string | null
}

/** Tự sửa số điện thoại trong hồ sơ nhân viên (để trống = xoá số). */
export function PhoneEditModal({ open, onClose, currentPhone }: PhoneEditModalProps) {
  const notify = useNotify()
  const update = useUpdatePhone()
  const form = useForm<PhoneValues>({ resolver: zodResolver(phoneSchema), defaultValues: { phone: currentPhone ?? '' } })

  useEffect(() => {
    if (open) form.reset({ phone: currentPhone ?? '' })
  }, [open, currentPhone, form])

  const close = () => {
    update.reset()
    onClose()
  }

  const submit = form.handleSubmit((v) =>
    update.mutate(
      { phone: v.phone || null },
      {
        onSuccess: () => {
          notify.success(v.phone ? 'Đã cập nhật số điện thoại' : 'Đã xoá số điện thoại')
          close()
        },
      },
    ),
  )

  return (
    <SheetModal open={open} title="Số điện thoại" width={460} okText="Lưu" confirmLoading={update.isPending} onOk={() => void submit()} onCancel={close}>
      {update.isError && <Alert type="error" showIcon message={getErrorMessage(update.error)} />}
      <SheetForm stacked onSubmit={() => void submit()}>
        <FormSection hint="Để trống nếu muốn xoá số.">
          <FormInput control={form.control} name="phone" label="Số điện thoại liên hệ" type="tel" inputMode="tel" autoComplete="tel" placeholder="VD: 0901 234 567" />
        </FormSection>
      </SheetForm>
    </SheetModal>
  )
}
