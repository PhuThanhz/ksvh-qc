import { AppLogo } from '@/components/layout/AppLogo'

/** Lời chào thay cho form trong lúc mở app. */
export function WelcomeCard({ name }: { name: string }) {
  return (
    <main className="auth-page">
      <div className="auth-card">
        <AppLogo size={76} tile />
        <div className="auth-welcome" role="status">
          <svg className="auth-welcome__tick" viewBox="0 0 64 64" aria-hidden="true"><path d="M20 33l8.5 8.5L45 24" /></svg>
          <p className="auth-welcome__hello">Xin chào,</p>
          <p className="auth-welcome__name">{name}</p>
        </div>
      </div>
    </main>
  )
}
