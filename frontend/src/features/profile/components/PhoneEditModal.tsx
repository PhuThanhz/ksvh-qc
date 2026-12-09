import { PhoneOutlined } from '@ant-design/icons'
import { zodResolver } from '@hookform/resolvers/zod'
import { Alert, Form, Modal } from 'antd'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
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
    <Modal
      open={open}
      title="Số điện thoại"
      onCancel={close}
      onOk={() => void submit()}
      okText="Lưu"
      cancelText="Huỷ"
      okButtonProps={{ className: 'btn-solid-ios', loading: update.isPending }}
      centered
      destroyOnHidden
      width={400}
    >
      {update.isError && <Alert type="error" showIcon message={getErrorMessage(update.error)} style={{ marginBottom: 16 }} />}
      <Form layout="vertical" requiredMark={false} onFinish={() => void submit()}>
        <FormInput
          control={form.control}
          name="phone"
          label="Số điện thoại liên hệ"
          prefix={<PhoneOutlined style={{ color: '#94a3b8' }} />}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="Vd: 0901 234 567"
          extra="Để trống nếu muốn xoá số."
        />
        <button type="submit" hidden aria-hidden />
      </Form>
    </Modal>
  )
}
