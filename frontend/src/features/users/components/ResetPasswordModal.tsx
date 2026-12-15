import { zodResolver } from '@hookform/resolvers/zod'
import { Button, Space } from 'antd'
import { useEffect, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { SheetForm } from '@/components/data-entry/SheetForm'
import { FormSection } from '@/components/data-entry/FormSection'
import { SheetModal } from '@/components/feedback/SheetModal'
import { FormInput } from '@/components/data-entry/FormInput'
import { useNotify } from '@/components/feedback/useNotify'
import { useResetPassword } from '@/features/users/hooks/useUserMutations'
import { passwordResetSchema, type PasswordResetValues } from '@/features/users/schemas/user.schema'
import type { User } from '@/features/users/users.types'
import { applyFieldErrors, getErrorMessage } from '@/lib/http'

const EMPTY: PasswordResetValues = { newPassword: '', confirm: '' }

function generateRandomPassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
  const digits = '23456789'
  const randomChars = Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
  const randomDigits = Array.from({ length: 4 }, () => digits[Math.floor(Math.random() * digits.length)]).join('')
  return `Ksvh@${randomChars}${randomDigits}`
}

export function ResetPasswordModal({ user, onClose }: { user?: User; onClose: () => void }) {
  const notify = useNotify()
  const reset = useResetPassword()
  const [copiedPassword, setCopiedPassword] = useState('')
  const form = useForm<PasswordResetValues>({ resolver: zodResolver(passwordResetSchema), defaultValues: EMPTY })
  const currentPassword = useWatch({ control: form.control, name: 'newPassword' })
  const copied = Boolean(copiedPassword && copiedPassword === currentPassword)

  useEffect(() => {
    if (user) {
      form.reset(EMPTY)
    }
  }, [user, form])

  const onGenerate = () => {
    const pw = generateRandomPassword()
    form.setValue('newPassword', pw, { shouldValidate: true })
    form.setValue('confirm', pw, { shouldValidate: true })
  }

  const onCopy = async () => {
    if (!currentPassword) return
    try {
      await navigator.clipboard.writeText(currentPassword)
      setCopiedPassword(currentPassword)
      notify.success('Đã sao chép mật khẩu vào clipboard')
    } catch {
      notify.error('Không thể sao chép mật khẩu')
    }
  }

  const onSubmit = form.handleSubmit(({ newPassword }) => {
    if (!user) return
    reset.mutate(
      { id: user.id, body: { newPassword } },
      {
        onSuccess: () => {
          notify.success(`Đã đặt lại mật khẩu cho ${user.username}; mọi phiên đăng nhập của họ đã bị thu hồi`)
          onClose()
        },
        onError: (err) => {
          if (!applyFieldErrors(err, form.setError)) notify.error(getErrorMessage(err))
        },
      },
    )
  })

  return (
    <SheetModal
      open={Boolean(user)}
      title={user ? `Đặt lại mật khẩu: ${user.fullName}` : ''}
      okText="Đặt lại"
      okButtonProps={{ danger: true }}
      confirmLoading={reset.isPending}
      onOk={() => void onSubmit()}
      onCancel={onClose}
    >
      <SheetForm onSubmit={() => void onSubmit()}>
        <FormSection
          title={user?.username}
          hint="Người này sẽ bị đăng xuất khỏi mọi thiết bị ngay lập tức."
          extra={
            <Space size={0} wrap>
              <Button type="link" size="small" onClick={onGenerate}>
                Tạo ngẫu nhiên
              </Button>
              {currentPassword && (
                <Button type="link" size="small" onClick={() => void onCopy()}>
                  {copied ? 'Đã chép' : 'Sao chép'}
                </Button>
              )}
            </Space>
          }
        >
          <FormInput control={form.control} name="newPassword" label="Mật khẩu mới" type="password" required autoComplete="new-password" />
          <FormInput control={form.control} name="confirm" label="Nhập lại" type="password" required autoComplete="new-password" />
        </FormSection>
      </SheetForm>
    </SheetModal>
  )
}
