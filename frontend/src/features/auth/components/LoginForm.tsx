import { zodResolver } from '@hookform/resolvers/zod'
import { Button, Form } from 'antd'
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
  const { control, handleSubmit, getValues, formState: { errors } } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: '', password: '' },
  })
  // Hai ô nhập gộp một khung nên lỗi hiện một dòng ngay dưới khung
  const error = errors.username?.message ?? errors.password?.message
  const [forgotOpen, setForgotOpen] = useState(false)

  return (
    <>
      <Form layout="vertical" onFinish={handleSubmit(onSubmit)} requiredMark={false} className="auth-form">
        <div className="auth-fields">
          <FormInput
            control={control}
            name="username"
            size="large"
            placeholder="Tên đăng nhập"
            aria-label="Tên đăng nhập"
            autoComplete="username"
            autoCapitalize="none"
          />
          <FormInput
            control={control}
            name="password"
            type="password"
            size="large"
            placeholder="Mật khẩu"
            aria-label="Mật khẩu"
            autoComplete="current-password"
          />
        </div>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <Button type="primary" htmlType="submit" size="large" block loading={loading} className="btn-solid-ios">
          Đăng nhập
        </Button>
        <Button type="link" block onClick={() => setForgotOpen(true)} className="auth-forgot">
          Quên mật khẩu?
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
