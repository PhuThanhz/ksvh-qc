import { Alert, Dropdown } from 'antd'
import { useState } from 'react'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { ForgotPasswordForm } from '@/features/auth/components/ForgotPasswordForm'
import { LoginForm } from '@/features/auth/components/LoginForm'
import { WelcomeCard } from '@/features/auth/components/WelcomeCard'
import { useLogin } from '@/features/auth/hooks/useLogin'
import { useSession } from '@/features/auth/hooks/useSession'
import type { LoginFormValues } from '@/features/auth/schemas/login.schema'
import { useNotify } from '@/hooks/useNotify'
import { getErrorMessage } from '@/lib/http'

/** Tài khoản thử của môi trường dev, khớp `app.seed.users` trong application-dev.yml. Bản đóng gói không chứa danh sách này. */
const QUICK_ROLES = import.meta.env.DEV ? [
  { user: 'admin', label: 'Super Admin – Quản trị viên', pass: 'Admin@123' },
  { user: 'manager', label: 'Quản lý Kiểm soát Vận hành', pass: 'Manager@123' },
  { user: 'lead', label: 'Trưởng nhóm KSVH', pass: 'Lead@123' },
  { user: 'inspector', label: 'Nhân viên KSVH', pass: 'Inspector@123' },
  { user: 'store', label: 'Cửa hàng trưởng', pass: 'Store@123' },
  { user: 'obm', label: 'OBM', pass: 'Obm@123' },
] : []

export function LoginPage() {
  const login = useLogin()
  const notify = useNotify()
  const { status, user, endReason } = useSession()
  const [username, setUsername] = useState('')
  const [forgot, setForgot] = useState(false)

  const submit = (values: LoginFormValues) =>
    login.mutate(values, { onError: (err) => notify.error(getErrorMessage(err)) })

  // Đã đăng nhập: GuestRoute lo việc chuyển vào app, ở đây chỉ hiện lời chào
  if (status === 'authenticated' && user) return <WelcomeCard name={user.fullName} />

  if (forgot) return <ForgotPasswordForm initialUsername={username} onBack={() => setForgot(false)} />

  const sampleAccounts = QUICK_ROLES.length > 0 && (
    <Dropdown
      trigger={['click']}
      placement="top"
      disabled={login.isPending}
      menu={{
        items: QUICK_ROLES.map((role) => ({
          key: role.user,
          label: `${role.label} (${role.user})`,
          onClick: () => submit({ username: role.user, password: role.pass }),
        })),
      }}
    >
      <button type="button" className="auth-samples">Tài khoản mẫu</button>
    </Dropdown>
  )

  return (
    <AuthLayout title="Đăng nhập KSVH QC" footer={sampleAccounts}>
      {endReason === 'expired' && (
        <Alert type="warning" showIcon title="Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại" />
      )}

      <LoginForm
        loading={login.isPending}
        initialUsername={username}
        onForgot={(name) => {
          login.reset()
          setUsername(name)
          setForgot(true)
        }}
        onSubmit={submit}
      />
    </AuthLayout>
  )
}
