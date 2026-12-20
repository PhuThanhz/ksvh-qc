import { zodResolver } from '@hookform/resolvers/zod'
import { Button, Form } from 'antd'
import { useForm } from 'react-hook-form'
import { FormInput } from '@/components/data-entry/FormInput'
import { loginSchema, type LoginFormValues } from '@/features/auth/schemas/login.schema'

export interface LoginFormProps {
  loading: boolean
  /** Tên đăng nhập điền sẵn khi quay lại từ bước quên mật khẩu. */
  initialUsername?: string
  onForgot: (username: string) => void
  onSubmit: (values: LoginFormValues) => void
}

export function LoginForm({ loading, initialUsername = '', onForgot, onSubmit }: LoginFormProps) {
  const { control, handleSubmit, getValues, formState: { errors } } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: initialUsername, password: '' },
  })
  // Hai ô nhập gộp một khung nên lỗi hiện một dòng ngay dưới khung
  const error = errors.username?.message ?? errors.password?.message

  return (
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
      <Button type="link" block onClick={() => onForgot(getValues('username').trim())} className="auth-link">
        Quên mật khẩu?
      </Button>
    </Form>
  )
}
