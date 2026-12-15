import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { Alert, Button } from 'antd'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { SheetForm } from '@/components/data-entry/SheetForm'
import { FormSection } from '@/components/data-entry/FormSection'
import { SheetModal } from '@/components/feedback/SheetModal'
import { FormInput } from '@/components/data-entry/FormInput'
import { authApi } from '@/features/auth/api/auth.api'
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  type ForgotPasswordValues,
  type ResetPasswordValues,
} from '@/features/auth/schemas/forgot-password.schema'
import { useNotify } from '@/hooks/useNotify'
import { getErrorMessage } from '@/lib/http'

export interface ForgotPasswordModalProps {
  open: boolean
  onClose: () => void
  /** Tên đăng nhập đang gõ ở form đăng nhập, điền sẵn cho bước 1. */
  initialUsername?: string
}


/**
 * Quên mật khẩu 2 bước: (1) nhập tên đăng nhập → server gửi mã 6 số tới email của tài khoản;
 * (2) nhập mã + mật khẩu mới. Server luôn trả lời giống nhau ở bước 1 nên không biết tài khoản có tồn tại không.
 */
export function ForgotPasswordModal({ open, onClose, initialUsername = '' }: ForgotPasswordModalProps) {
  const notify = useNotify()
  const [username, setUsername] = useState<string | null>(null)
  const [cooldown, setCooldown] = useState(0)
  const [ttlMinutes, setTtlMinutes] = useState(10)

  const requestForm = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { username: initialUsername },
  })
  const resetForm = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { code: '', newPassword: '', confirmPassword: '' },
  })

  const sendCode = useMutation({
    mutationFn: (name: string) => authApi.forgotPassword({ username: name }),
    onSuccess: (res, name) => {
      setUsername(name)
      setCooldown(res.resendAfterSeconds)
      setTtlMinutes(res.codeTtlMinutes)
    },
  })
  const reset = useMutation({
    mutationFn: (v: ResetPasswordValues & { username: string }) =>
      authApi.resetPassword({ username: v.username, code: v.code.trim(), newPassword: v.newPassword }),
  })

  // Đếm ngược cho nút "Gửi lại mã"
  useEffect(() => {
    if (cooldown <= 0) return
    const t = setTimeout(() => setCooldown((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  const close = () => {
    setUsername(null)
    setCooldown(0)
    requestForm.reset({ username: initialUsername })
    resetForm.reset()
    sendCode.reset()
    reset.reset()
    onClose()
  }

  const submitRequest = requestForm.handleSubmit((v) => sendCode.mutate(v.username.trim()))
  const submitReset = resetForm.handleSubmit((v) => {
    if (!username) return
    reset.mutate(
      { ...v, username },
      {
        onSuccess: () => {
          notify.success('Đã đặt lại mật khẩu. Hãy đăng nhập bằng mật khẩu mới.')
          close()
        },
      },
    )
  })

  const step = username ? 'reset' : 'request'

  return (
    <SheetModal
      open={open}
      title="Quên mật khẩu"
      width={460}
      okText={step === 'request' ? 'Gửi mã' : 'Đặt lại mật khẩu'}
      cancelText={step === 'request' ? 'Huỷ' : 'Quay lại'}
      confirmLoading={step === 'request' ? sendCode.isPending : reset.isPending}
      cancelButtonProps={{ onClick: step === 'request' ? close : () => setUsername(null) }}
      onOk={() => void (step === 'request' ? submitRequest() : submitReset())}
      onCancel={close}
    >
      {step === 'request' ? (
        <>
          {sendCode.isError && <Alert type="error" showIcon message={getErrorMessage(sendCode.error)} />}
          <SheetForm stacked onSubmit={() => void submitRequest()}>
            <FormSection hint="Nếu tài khoản đã khai báo email, hệ thống sẽ gửi mã xác nhận 6 số tới email đó.">
              <FormInput control={requestForm.control} name="username" label="Tên đăng nhập" autoComplete="username" autoCapitalize="none" />
            </FormSection>
          </SheetForm>
        </>
      ) : (
        <>
          {reset.isError && <Alert type="error" showIcon message={getErrorMessage(reset.error)} />}
          <SheetForm stacked onSubmit={() => void submitReset()}>
            <FormSection
              hint={`Nếu tài khoản "${username}" có email, mã đã được gửi tới đó và có hiệu lực ${ttlMinutes} phút. Không thấy email? Kiểm tra thư rác, hoặc liên hệ Quản trị hệ thống nếu tài khoản chưa có email.`}
            >
              <FormInput
                control={resetForm.control}
                name="code"
                label="Mã xác nhận"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="6 chữ số"
              />
            </FormSection>
            <FormSection hint="Tối thiểu 8 ký tự, có cả chữ và số.">
              <FormInput control={resetForm.control} name="newPassword" label="Mật khẩu mới" type="password" autoComplete="new-password" />
              <FormInput control={resetForm.control} name="confirmPassword" label="Nhập lại mật khẩu mới" type="password" autoComplete="new-password" />
            </FormSection>
            <Button type="link" disabled={cooldown > 0 || sendCode.isPending} onClick={() => username && sendCode.mutate(username)}>
              {cooldown > 0 ? `Gửi lại mã sau ${cooldown} giây` : 'Gửi lại mã'}
            </Button>
          </SheetForm>
        </>
      )}
    </SheetModal>
  )
}
