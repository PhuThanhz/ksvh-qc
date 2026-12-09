import { LockOutlined } from '@ant-design/icons'
import { zodResolver } from '@hookform/resolvers/zod'
import { Alert, Form, Modal, Typography } from 'antd'
import { useForm } from 'react-hook-form'
import { FormInput } from '@/components/data-entry/FormInput'
import { useChangePassword } from '@/features/auth/hooks/useChangePassword'
import {
  changePasswordSchema,
  type ChangePasswordFormValues,
} from '@/features/auth/schemas/change-password.schema'
import { useNotify } from '@/hooks/useNotify'
import { getErrorMessage } from '@/lib/http'

export interface ChangePasswordModalProps {
  open: boolean
  onClose: () => void
}

const EMPTY: ChangePasswordFormValues = { currentPassword: '', newPassword: '', confirmPassword: '' }

/** Người dùng tự đổi mật khẩu của mình. Dùng chung cho /admin và /qc. */
export function ChangePasswordModal({ open, onClose }: ChangePasswordModalProps) {
  const notify = useNotify()
  const changePassword = useChangePassword()
  const { control, handleSubmit, reset } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: EMPTY,
  })

  const close = () => {
    reset(EMPTY)
    changePassword.reset()
    onClose()
  }

  const submit = handleSubmit((values) =>
    changePassword.mutate(values, {
      onSuccess: () => {
        notify.success('Đã đổi mật khẩu. Các thiết bị khác sẽ phải đăng nhập lại.')
        close()
      },
    }),
  )

  return (
    <Modal
      open={open}
      title="Đổi mật khẩu"
      okText="Đổi mật khẩu"
      cancelText="Huỷ"
      onOk={() => void submit()}
      onCancel={close}
      confirmLoading={changePassword.isPending}
      okButtonProps={{ className: 'btn-solid-ios' }}
      destroyOnHidden
      centered
      width={420}
    >
      <Typography.Paragraph type="secondary" style={{ fontSize: 13 }}>
        Mật khẩu mới tối thiểu 8 ký tự, có cả chữ và số. Sau khi đổi, các thiết bị khác sẽ bị đăng xuất.
      </Typography.Paragraph>
      {changePassword.isError && (
        <Alert type="error" showIcon message={getErrorMessage(changePassword.error)} style={{ marginBottom: 16 }} />
      )}
      <Form layout="vertical" requiredMark={false} onFinish={() => void submit()}>
        <FormInput
          control={control}
          name="currentPassword"
          label="Mật khẩu hiện tại"
          type="password"
          prefix={<LockOutlined style={{ color: '#94a3b8' }} />}
          autoComplete="current-password"
        />
        <FormInput
          control={control}
          name="newPassword"
          label="Mật khẩu mới"
          type="password"
          prefix={<LockOutlined style={{ color: '#94a3b8' }} />}
          autoComplete="new-password"
        />
        <FormInput
          control={control}
          name="confirmPassword"
          label="Nhập lại mật khẩu mới"
          type="password"
          prefix={<LockOutlined style={{ color: '#94a3b8' }} />}
          autoComplete="new-password"
        />
        {/* Cho phép nhấn Enter để gửi */}
        <button type="submit" hidden aria-hidden />
      </Form>
    </Modal>
  )
}
