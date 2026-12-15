import { zodResolver } from '@hookform/resolvers/zod'
import { Alert, Button } from 'antd'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { SheetForm } from '@/components/data-entry/SheetForm'
import { FormSection } from '@/components/data-entry/FormSection'
import { SheetModal } from '@/components/feedback/SheetModal'
import { FormInput } from '@/components/data-entry/FormInput'
import { useConfirmEmailChange, useRequestEmailChange } from '@/features/profile/hooks/useProfile'
import {
  emailChangeSchema,
  emailCodeSchema,
  type EmailChangeValues,
  type EmailCodeValues,
} from '@/features/profile/schemas/profile.schema'
import { useNotify } from '@/hooks/useNotify'
import { getErrorMessage } from '@/lib/http'

export interface EmailChangeModalProps {
  open: boolean
  onClose: () => void
  currentEmail?: string | null
}


/** Đổi email 2 bước: (1) email mới + mật khẩu → mã gửi tới email mới; (2) nhập mã → lưu. */
export function EmailChangeModal({ open, onClose, currentEmail }: EmailChangeModalProps) {
  const notify = useNotify()
  const [pending, setPending] = useState<{ email: string; password: string; ttl: number } | null>(null)
  const [cooldown, setCooldown] = useState(0)
  const request = useRequestEmailChange()
  const confirm = useConfirmEmailChange()

  const emailForm = useForm<EmailChangeValues>({
    resolver: zodResolver(emailChangeSchema),
    defaultValues: { newEmail: '', currentPassword: '' },
  })
  const codeForm = useForm<EmailCodeValues>({ resolver: zodResolver(emailCodeSchema), defaultValues: { code: '' } })

  useEffect(() => {
    if (cooldown <= 0) return
    const t = setTimeout(() => setCooldown((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  const close = () => {
    setPending(null)
    setCooldown(0)
    emailForm.reset()
    codeForm.reset()
    request.reset()
    confirm.reset()
    onClose()
  }

  const send = (newEmail: string, currentPassword: string) =>
    request.mutate(
      { newEmail, currentPassword },
      {
        onSuccess: (res) => {
          setPending({ email: res.email, password: currentPassword, ttl: res.codeTtlMinutes })
          setCooldown(res.resendAfterSeconds)
        },
      },
    )

  const submitEmail = emailForm.handleSubmit((v) => send(v.newEmail, v.currentPassword))
  const submitCode = codeForm.handleSubmit((v) =>
    confirm.mutate(
      { code: v.code },
      {
        onSuccess: (profile) => {
          notify.success(`Đã đổi email thành ${profile.email ?? ''}`)
          close()
        },
      },
    ),
  )

  const error = pending ? (confirm.error ?? request.error) : request.error

  return (
    <SheetModal
      open={open}
      title="Đổi email"
      width={460}
      okText={pending ? 'Xác nhận' : 'Gửi mã'}
      cancelText={pending ? 'Quay lại' : 'Huỷ'}
      confirmLoading={pending ? confirm.isPending : request.isPending}
      cancelButtonProps={{ onClick: pending ? () => setPending(null) : close }}
      onOk={() => void (pending ? submitCode() : submitEmail())}
      onCancel={close}
    >
      {error && <Alert type="error" showIcon message={getErrorMessage(error)} />}
      {!pending ? (
        <SheetForm stacked onSubmit={() => void submitEmail()}>
          <FormSection
            hint={`Hệ thống gửi mã 6 số tới email mới để xác nhận.${currentEmail ? ` Email hiện tại: ${currentEmail}.` : ''}`}
          >
            <FormInput control={emailForm.control} name="newEmail" label="Email mới" type="email" autoComplete="email" autoCapitalize="none" />
            <FormInput control={emailForm.control} name="currentPassword" label="Mật khẩu hiện tại" type="password" autoComplete="current-password" />
          </FormSection>
        </SheetForm>
      ) : (
        <SheetForm stacked onSubmit={() => void submitCode()}>
          <FormSection
            hint={`Đã gửi mã tới ${pending.email}, hiệu lực ${pending.ttl} phút. Không thấy email? Kiểm tra thư rác.`}
          >
            <FormInput
              control={codeForm.control}
              name="code"
              label="Mã xác nhận"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="6 chữ số"
            />
          </FormSection>
          <Button type="link" disabled={cooldown > 0 || request.isPending} onClick={() => send(pending.email, pending.password)}>
            {cooldown > 0 ? `Gửi lại mã sau ${cooldown} giây` : 'Gửi lại mã'}
          </Button>
        </SheetForm>
      )}
    </SheetModal>
  )
}
