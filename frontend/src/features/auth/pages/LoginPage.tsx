import { CrownOutlined, SafetyCertificateOutlined, ShopOutlined } from '@ant-design/icons'
import { Alert, Divider, Flex, Tooltip } from 'antd'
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
    label: 'Admin',
    fullName: 'Quản trị viên (admin)',
    icon: <CrownOutlined style={{ color: '#007aff', fontSize: 13 }} />,
    user: 'admin',
    pass: 'Admin@123',
  },
  {
    key: 'inspector',
    label: 'QC',
    fullName: 'Chuyên viên QC (inspector)',
    icon: <SafetyCertificateOutlined style={{ color: '#34c759', fontSize: 13 }} />,
    user: 'inspector',
    pass: 'Inspector@123',
  },
  {
    key: 'store',
    label: 'Cửa hàng',
    fullName: 'Cửa hàng trưởng (store)',
    icon: <ShopOutlined style={{ color: '#ff9500', fontSize: 13 }} />,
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
    <AuthLayout title="KSVH QC" subtitle="Đăng nhập để vào hệ thống quản lý">
      {login.isError ? (
        <Alert
          type="error"
          showIcon
          message={getErrorMessage(login.error)}
          style={{ marginBottom: 16, borderRadius: 8 }}
        />
      ) : (
        endReason === 'expired' && (
          <Alert
            type="warning"
            showIcon
            message="Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại"
            style={{ marginBottom: 16, borderRadius: 8 }}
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

      <Divider className="auth-apple-divider">
        Hoặc đăng nhập nhanh bằng tài khoản mẫu
      </Divider>

      <Flex gap={8} justify="center">
        {QUICK_ROLES.map((role) => (
          <Tooltip key={role.key} title={role.fullName}>
            <button
              type="button"
              disabled={login.isPending}
              onClick={() => handleQuickLogin(role.user, role.pass)}
              className="auth-apple-role-btn"
            >
              {role.icon}
              <span>{role.label}</span>
            </button>
          </Tooltip>
        ))}
      </Flex>
    </AuthLayout>
  )
}
