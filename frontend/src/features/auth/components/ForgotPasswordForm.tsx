import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { Alert, Button, Form } from 'antd'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { FormInput } from '@/components/data-entry/FormInput'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { authApi } from '@/features/auth/api/auth.api'
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  type ForgotPasswordValues,
  type ResetPasswordValues,
} from '@/features/auth/schemas/forgot-password.schema'
import { useNotify } from '@/hooks/useNotify'
import { getErrorMessage } from '@/lib/http'

export interface ForgotPasswordFormProps {
  /** Tên đăng nhập đang gõ ở form đăng nhập, điền sẵn cho bước 1. */
  initialUsername: string
  onBack: () => void
}

/**
 * Quên mật khẩu 2 bước, hiện ngay trong khung đăng nhập: (1) nhập tên đăng nhập → server gửi mã 6 số tới email;
 * (2) nhập mã + mật khẩu mới. Server luôn trả lời giống nhau ở bước 1 nên không biết tài khoản có tồn tại không.
 */
export function ForgotPasswordForm({ initialUsername, onBack }: ForgotPasswordFormProps) {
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

  if (!username) {
    const error = requestForm.formState.errors.username?.message
    return (
      <AuthLayout key="request" title="Quên mật khẩu?" hint="Mã xác nhận sẽ được gửi tới email của tài khoản.">
        {sendCode.isError && <Alert type="error" showIcon title={getErrorMessage(sendCode.error)} />}
        <Form onFinish={requestForm.handleSubmit((v) => sendCode.mutate(v.username.trim()))} className="auth-form">
          <div className="auth-fields">
            <FormInput control={requestForm.control} name="username" size="large" placeholder="Tên đăng nhập"
              aria-label="Tên đăng nhập" autoComplete="username" autoCapitalize="none" autoFocus />
          </div>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <Button type="primary" htmlType="submit" size="large" block loading={sendCode.isPending} className="btn-solid-ios">
            Gửi mã
          </Button>
          <Button type="link" block onClick={onBack} className="auth-link">Quay lại đăng nhập</Button>
        </Form>
      </AuthLayout>
    )
  }

  const { errors } = resetForm.formState
  const error = errors.code?.message ?? errors.newPassword?.message ?? errors.confirmPassword?.message
  const submitReset = resetForm.handleSubmit((v) =>
    reset.mutate({ ...v, username }, {
      onSuccess: () => {
        notify.success('Đã đặt lại mật khẩu. Hãy đăng nhập bằng mật khẩu mới.')
        onBack()
      },
    }),
  )
  const requestError = reset.error ?? sendCode.error

  return (
    <AuthLayout key="reset" title="Đặt mật khẩu mới"
      hint={`Nếu tài khoản “${username}” có email, mã 6 số đã được gửi và có hiệu lực ${ttlMinutes} phút. Không thấy thư? Xem mục thư rác hoặc liên hệ quản trị hệ thống.`}>
      {requestError && <Alert type="error" showIcon title={getErrorMessage(requestError)} />}
      <Form onFinish={submitReset} className="auth-form">
        <div className="auth-fields">
          <FormInput control={resetForm.control} name="code" size="large" placeholder="Mã 6 số" aria-label="Mã xác nhận 6 số"
            inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus />
          <FormInput control={resetForm.control} name="newPassword" type="password" size="large"
            placeholder="Mật khẩu mới" aria-label="Mật khẩu mới" autoComplete="new-password" />
          <FormInput control={resetForm.control} name="confirmPassword" type="password" size="large"
            placeholder="Nhập lại mật khẩu mới" aria-label="Nhập lại mật khẩu mới" autoComplete="new-password" />
        </div>
        {error
          ? <p className="auth-error" role="alert">{error}</p>
          : <p className="auth-note">Mật khẩu tối thiểu 8 ký tự, có cả chữ và số.</p>}
        <Button type="primary" htmlType="submit" size="large" block loading={reset.isPending} className="btn-solid-ios">
          Đặt lại mật khẩu
        </Button>
        <div className="auth-links">
          <Button type="link" onClick={onBack} className="auth-link">Quay lại</Button>
          <Button type="link" disabled={cooldown > 0 || sendCode.isPending} onClick={() => sendCode.mutate(username)} className="auth-link">
            {cooldown > 0 ? `Gửi lại mã (${cooldown}s)` : 'Gửi lại mã'}
          </Button>
        </div>
      </Form>
    </AuthLayout>
  )
}
