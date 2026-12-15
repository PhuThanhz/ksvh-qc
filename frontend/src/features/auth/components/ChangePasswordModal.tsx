import { zodResolver } from '@hookform/resolvers/zod'
import { Alert } from 'antd'
import { useForm } from 'react-hook-form'
import { SheetForm } from '@/components/data-entry/SheetForm'
import { FormSection } from '@/components/data-entry/FormSection'
import { SheetModal } from '@/components/feedback/SheetModal'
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
    <SheetModal
      open={open}
      title="Đổi mật khẩu"
      width={460}
      okText="Đổi mật khẩu"
      confirmLoading={changePassword.isPending}
      onOk={() => void submit()}
      onCancel={close}
    >
      {changePassword.isError && <Alert type="error" showIcon message={getErrorMessage(changePassword.error)} />}
      <SheetForm stacked onSubmit={() => void submit()}>
        <FormSection>
          <FormInput control={control} name="currentPassword" label="Mật khẩu hiện tại" type="password" autoComplete="current-password" />
        </FormSection>
        <FormSection hint="Tối thiểu 8 ký tự, có cả chữ và số. Sau khi đổi, các thiết bị khác sẽ bị đăng xuất.">
          <FormInput control={control} name="newPassword" label="Mật khẩu mới" type="password" autoComplete="new-password" />
          <FormInput control={control} name="confirmPassword" label="Nhập lại mật khẩu mới" type="password" autoComplete="new-password" />
        </FormSection>
      </SheetForm>
    </SheetModal>
  )
}
