import { Alert, Dropdown } from 'antd'
import { useNavigate, useSearchParams } from 'react-router'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { LoginForm } from '@/features/auth/components/LoginForm'
import { useLogin } from '@/features/auth/hooks/useLogin'
import { useSession } from '@/features/auth/hooks/useSession'
import { useNotify } from '@/hooks/useNotify'
import { getErrorMessage } from '@/lib/http'
import { getHomePath } from '@/permissions/areas'
import { safeRedirectPath } from '@/utils/safe-redirect'

const QUICK_ROLES = [
  {
    key: 'admin',
    fullName: 'Quản trị viên (admin)',
    user: 'admin',
    pass: 'Admin@123',
  },
  {
    key: 'inspector',
    fullName: 'Chuyên viên QC (inspector)',
    user: 'inspector',
    pass: 'Inspector@123',
  },
  {
    key: 'store',
    fullName: 'Cửa hàng trưởng (store)',
    user: 'store',
    pass: 'Store@123',
  },
]

export function LoginPage() {
  const login = useLogin()
  const notify = useNotify()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { endReason } = useSession()

  const handleQuickLogin = (username: string, password: string) => {
    login.mutate(
      { username, password },
      {
        onSuccess: (session) => {
          notify.success(`Đăng nhập thành công! Xin chào ${session.user.fullName}`)
          navigate(safeRedirectPath(params.get('redirect')) ?? getHomePath(session.user), { replace: true })
        },
      },
    )
  }

  return (
    <AuthLayout title="Đăng nhập KSVH QC">
      {login.isError ? (
        <Alert
          type="error"
          showIcon
          message={getErrorMessage(login.error)}
        />
      ) : (
        endReason === 'expired' && (
          <Alert
            type="warning"
            showIcon
            message="Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại"
          />
        )
      )}

      <LoginForm
        loading={login.isPending}
        onSubmit={(values) =>
          login.mutate(values, {
            onSuccess: (session) => {
              notify.success(`Đăng nhập thành công! Xin chào ${session.user.fullName}`)
              navigate(safeRedirectPath(params.get('redirect')) ?? getHomePath(session.user), { replace: true })
            },
          })
        }
      />

      <Dropdown
        trigger={['click']}
        placement="top"
        disabled={login.isPending}
        menu={{
          items: QUICK_ROLES.map((role) => ({
            key: role.key,
            label: role.fullName,
            onClick: () => handleQuickLogin(role.user, role.pass),
          })),
        }}
      >
        <button type="button" className="auth-samples">Tài khoản mẫu</button>
      </Dropdown>
    </AuthLayout>
  )
}
