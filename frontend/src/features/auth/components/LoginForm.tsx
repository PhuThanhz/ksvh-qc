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
          label="Tên đăng nhập"
          size="large"
          placeholder="Nhập tên đăng nhập"
          prefix={<UserOutlined />}
          autoComplete="username"
          autoCapitalize="none"
        />
        <FormInput
          control={control}
          name="password"
          label="Mật khẩu"
          type="password"
          size="large"
          placeholder="Nhập mật khẩu"
          prefix={<LockOutlined />}
          autoComplete="current-password"
        />
        <Flex justify="space-between" align="center" style={{ marginBottom: 20, marginTop: 4 }}>
          <Checkbox defaultChecked>Ghi nhớ đăng nhập</Checkbox>
          <Button type="link" onClick={() => setForgotOpen(true)} className="auth-apple-forgot">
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
