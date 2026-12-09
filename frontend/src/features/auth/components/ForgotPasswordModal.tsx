import { LockOutlined, MailOutlined, NumberOutlined, UserOutlined } from '@ant-design/icons'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { Alert, Button, Form, Modal, Typography } from 'antd'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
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

const iconStyle = { color: '#94a3b8' }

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
    <Modal
      open={open}
      title="Quên mật khẩu"
      onCancel={close}
      centered
      destroyOnHidden
      width={420}
      footer={
        step === 'request'
          ? [
              <Button key="cancel" onClick={close}>
                Huỷ
              </Button>,
              <Button key="send" type="primary" className="btn-solid-ios" loading={sendCode.isPending} onClick={() => void submitRequest()}>
                Gửi mã xác nhận
              </Button>,
            ]
          : [
              <Button key="back" onClick={() => setUsername(null)}>
                Quay lại
              </Button>,
              <Button key="reset" type="primary" className="btn-solid-ios" loading={reset.isPending} onClick={() => void submitReset()}>
                Đặt lại mật khẩu
              </Button>,
            ]
      }
    >
      {step === 'request' ? (
        <>
          <Typography.Paragraph type="secondary" style={{ fontSize: 13 }}>
            Nhập tên đăng nhập. Nếu tài khoản đã khai báo email, hệ thống sẽ gửi mã xác nhận 6 số tới email đó.
          </Typography.Paragraph>
          {sendCode.isError && (
            <Alert type="error" showIcon message={getErrorMessage(sendCode.error)} style={{ marginBottom: 16 }} />
          )}
          <Form layout="vertical" requiredMark={false} onFinish={() => void submitRequest()}>
            <FormInput
              control={requestForm.control}
              name="username"
              label="Tên đăng nhập"
              prefix={<UserOutlined style={iconStyle} />}
              autoComplete="username"
              autoCapitalize="none"
            />
            <button type="submit" hidden aria-hidden />
          </Form>
        </>
      ) : (
        <>
          <Alert
            type="info"
            showIcon
            icon={<MailOutlined />}
            style={{ marginBottom: 16 }}
            message={`Nếu tài khoản "${username}" có email, mã xác nhận đã được gửi tới email đó.`}
            description={`Mã có hiệu lực trong ${ttlMinutes} phút. Không thấy email? Kiểm tra thư rác, hoặc liên hệ Quản trị hệ thống nếu tài khoản chưa có email.`}
          />
          {reset.isError && (
            <Alert type="error" showIcon message={getErrorMessage(reset.error)} style={{ marginBottom: 16 }} />
          )}
          <Form layout="vertical" requiredMark={false} onFinish={() => void submitReset()}>
            <FormInput
              control={resetForm.control}
              name="code"
              label="Mã xác nhận"
              prefix={<NumberOutlined style={iconStyle} />}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="6 chữ số"
            />
            <FormInput
              control={resetForm.control}
              name="newPassword"
              label="Mật khẩu mới"
              type="password"
              prefix={<LockOutlined style={iconStyle} />}
              autoComplete="new-password"
              extra="Tối thiểu 8 ký tự, có cả chữ và số."
            />
            <FormInput
              control={resetForm.control}
              name="confirmPassword"
              label="Nhập lại mật khẩu mới"
              type="password"
              prefix={<LockOutlined style={iconStyle} />}
              autoComplete="new-password"
            />
            <button type="submit" hidden aria-hidden />
          </Form>
          <Button
            type="link"
            disabled={cooldown > 0 || sendCode.isPending}
            onClick={() => username && sendCode.mutate(username)}
            style={{ padding: 0 }}
          >
            {cooldown > 0 ? `Gửi lại mã sau ${cooldown} giây` : 'Gửi lại mã'}
          </Button>
        </>
      )}
    </Modal>
  )
}
