import { useEffect, type ReactNode } from 'react'
import { AppLogo } from '@/components/layout/AppLogo'

export interface AuthLayoutProps {
  title: string
  children: ReactNode
}

/** Khung trang đăng nhập: nền sáng trơn, logo, một dòng tiêu đề và form. Máy tính/iPad có thẻ trắng, điện thoại thì không. */
export function AuthLayout({ title, children }: AuthLayoutProps) {
  useEffect(() => {
    document.title = 'Đăng nhập · KSVH QC'
  }, [])

  return (
    <main className="auth-page">
      <div className="auth-card">
        <AppLogo size={68} />
        <h1 className="auth-card__title">{title}</h1>
        {children}
      </div>
    </main>
  )
}
