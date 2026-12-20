import { useEffect, type ReactNode } from 'react'
import { AppLogo } from '@/components/layout/AppLogo'

export interface AuthLayoutProps {
  title: string
  /** Một câu hướng dẫn ngắn dưới tiêu đề. */
  hint?: string
  /** Phần phụ ở đáy trang, nằm ngoài khung kính. */
  footer?: ReactNode
  children: ReactNode
}

/** Khung trang đăng nhập: ảnh nền sáng, khung kính trắng chứa logo, tiêu đề và form. */
export function AuthLayout({ title, hint, footer, children }: AuthLayoutProps) {
  useEffect(() => {
    document.title = 'Đăng nhập · KSVH QC'
  }, [])

  return (
    <main className="auth-page">
      <div className="auth-card">
        <AppLogo size={76} tile />
        <h1 className="auth-card__title">{title}</h1>
        {hint && <p className="auth-card__hint">{hint}</p>}
        {children}
      </div>
      {footer}
    </main>
  )
}
