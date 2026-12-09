import { LockOutlined, MailOutlined, NumberOutlined } from '@ant-design/icons'
import { zodResolver } from '@hookform/resolvers/zod'
import { Alert, Button, Form, Modal, Typography } from 'antd'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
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

const iconStyle = { color: '#94a3b8' }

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
    <Modal
      open={open}
      title="Đổi email"
      onCancel={close}
      centered
      destroyOnHidden
      width={420}
      footer={[
        pending ? (
          <Button key="back" onClick={() => setPending(null)}>
            Quay lại
          </Button>
        ) : (
          <Button key="cancel" onClick={close}>
            Huỷ
          </Button>
        ),
        <Button
          key="ok"
          type="primary"
          className="btn-solid-ios"
          loading={pending ? confirm.isPending : request.isPending}
          onClick={() => void (pending ? submitCode() : submitEmail())}
        >
          {pending ? 'Xác nhận' : 'Gửi mã xác nhận'}
        </Button>,
      ]}
    >
      {error && <Alert type="error" showIcon message={getErrorMessage(error)} style={{ marginBottom: 16 }} />}
      {!pending ? (
        <>
          <Typography.Paragraph type="secondary" style={{ fontSize: 13 }}>
            Email này dùng để nhận mã khi quên mật khẩu. Hệ thống gửi mã 6 số tới email mới để chắc chắn bạn nhập đúng.
            {currentEmail ? ` Email hiện tại: ${currentEmail}.` : ''}
          </Typography.Paragraph>
          <Form layout="vertical" requiredMark={false} onFinish={() => void submitEmail()}>
            <FormInput
              control={emailForm.control}
              name="newEmail"
              label="Email mới"
              prefix={<MailOutlined style={iconStyle} />}
              type="email"
              autoComplete="email"
              autoCapitalize="none"
            />
            <FormInput
              control={emailForm.control}
              name="currentPassword"
              label="Mật khẩu hiện tại"
              type="password"
              prefix={<LockOutlined style={iconStyle} />}
              autoComplete="current-password"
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
            message={`Đã gửi mã xác nhận tới ${pending.email}`}
            description={`Mã có hiệu lực trong ${pending.ttl} phút. Không thấy email? Kiểm tra thư rác.`}
          />
          <Form layout="vertical" requiredMark={false} onFinish={() => void submitCode()}>
            <FormInput
              control={codeForm.control}
              name="code"
              label="Mã xác nhận"
              prefix={<NumberOutlined style={iconStyle} />}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="6 chữ số"
            />
            <button type="submit" hidden aria-hidden />
          </Form>
          <Button
            type="link"
            disabled={cooldown > 0 || request.isPending}
            onClick={() => send(pending.email, pending.password)}
            style={{ padding: 0 }}
          >
            {cooldown > 0 ? `Gửi lại mã sau ${cooldown} giây` : 'Gửi lại mã'}
          </Button>
        </>
      )}
    </Modal>
  )
}
