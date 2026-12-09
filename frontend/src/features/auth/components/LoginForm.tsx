import { LockOutlined, UserOutlined } from '@ant-design/icons'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, Checkbox, Flex, Form } from 'antd'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { FormInput } from '@/components/data-entry/FormInput'
import { ForgotPasswordModal } from '@/features/auth/components/ForgotPasswordModal'
import { loginSchema, type LoginFormValues } from '@/features/auth/schemas/login.schema'

export interface LoginFormProps {
  loading: boolean
  onSubmit: (values: LoginFormValues) => void
}

export function LoginForm({ loading, onSubmit }: LoginFormProps) {
  const { control, handleSubmit, getValues } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: '', password: '' },
  })
  const [forgotOpen, setForgotOpen] = useState(false)

  return (
    <>
      <Form layout="vertical" onFinish={handleSubmit(onSubmit)} requiredMark={false} style={{ width: '100%' }}>
        <FormInput
          control={control}
          name="username"
          label={<span style={{ fontSize: 13, fontWeight: 500, color: '#334155' }}>Tên đăng nhập</span>}
          size="large"
          placeholder="Nhập tên đăng nhập"
          prefix={<UserOutlined style={{ color: '#94a3b8' }} />}
          autoComplete="username"
          autoCapitalize="none"
          style={{ borderRadius: 8, height: 42 }}
        />
        <FormInput
          control={control}
          name="password"
          label={<span style={{ fontSize: 13, fontWeight: 500, color: '#334155' }}>Mật khẩu</span>}
          type="password"
          size="large"
          placeholder="Nhập mật khẩu"
          prefix={<LockOutlined style={{ color: '#94a3b8' }} />}
          autoComplete="current-password"
          style={{ borderRadius: 8, height: 42 }}
        />
        <Flex justify="space-between" align="center" style={{ marginBottom: 20, marginTop: 4 }}>
          <Checkbox defaultChecked style={{ fontSize: 13, color: '#64748b' }}>
            Ghi nhớ đăng nhập
          </Checkbox>
          <Button
            type="link"
            onClick={() => setForgotOpen(true)}
            style={{ fontSize: 13, color: '#2563eb', padding: 0, height: 'auto' }}
          >
            Quên mật khẩu?
          </Button>
        </Flex>
        <Button type="primary" htmlType="submit" size="large" block loading={loading} className="btn-solid-ios">
          Đăng nhập
        </Button>
      </Form>
      {/* Đặt ngoài <Form>: sự kiện submit trong modal (portal) vẫn nổi bọt theo cây React lên form đăng nhập. */}
      {forgotOpen && (
        <ForgotPasswordModal
          open={forgotOpen}
          onClose={() => setForgotOpen(false)}
          initialUsername={getValues('username')}
        />
      )}
    </>
  )
}
