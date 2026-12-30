import { AppLogo } from '@/components/layout/AppLogo'

/** Màn chờ khi mở app (logo + vòng xoay). Kiểu dáng nằm trong index.html để hiện ngay từ lúc chưa tải xong code. */
export function AppSplash() {
  return (
    <div className="app-splash" role="status" aria-label="Đang tải">
      <span className="app-splash__logo"><AppLogo size={60} /></span>
      <span className="app-splash__spin" />
    </div>
  )
}
