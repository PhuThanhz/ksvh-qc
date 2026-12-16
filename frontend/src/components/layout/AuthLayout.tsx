import { Typography } from 'antd'
import { useEffect, type ReactNode } from 'react'
import { AppLogo } from '@/components/layout/AppLogo'

export interface AuthLayoutProps {
  title: string
  subtitle?: string
  children: ReactNode
}

/** Khung trang đăng nhập phong cách Apple Liquid Glass dịu mắt */
export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  useEffect(() => {
    document.title = `Đăng nhập · ${title}`
  }, [title])

  return (
    <div className="auth-apple-page">
      <div className="auth-apple-card">
        {/* Brand Header */}
        <div className="auth-apple-header">
          <div className="auth-apple-logo-wrap">
            <AppLogo size={56} />
          </div>
          <Typography.Title level={3} className="auth-apple-title">
            {title}
          </Typography.Title>
          {subtitle && (
            <Typography.Text className="auth-apple-subtitle">
              {subtitle}
            </Typography.Text>
          )}
        </div>

        {children}
      </div>
    </div>
  )
}
