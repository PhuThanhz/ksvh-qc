import { useEffect } from 'react'
import { Outlet, useNavigate } from 'react-router'

/** Đủ để đọc lời chào; trong lúc đó code của trang đích được tải trước nên gần như không phải chờ thêm. */
const GREETING_MS = 550
/** Dài hơn hiệu ứng chuyển cảnh, sau đó bỏ đánh dấu để các lần chuyển trang khác không bị ảnh hưởng. */
const CLEANUP_MS = 4000

/** Vừa đăng nhập xong: giữ trang đăng nhập (đang hiện lời chào) rồi chuyển mượt vào app. Kiểu dáng: styles/enter-app.css. */
export function EnterApp({ to }: { to: string }) {
  const navigate = useNavigate()

  useEffect(() => {
    void (to.startsWith('/qc') ? import('@/app/router/MobileShell') : import('@/app/router/AdminShell')).catch(() => undefined)
    const timer = window.setTimeout(() => {
      const root = document.documentElement
      root.setAttribute('data-entering', '')
      window.setTimeout(() => root.removeAttribute('data-entering'), CLEANUP_MS)
      void navigate(to, { replace: true, viewTransition: true })
    }, GREETING_MS)
    return () => window.clearTimeout(timer)
  }, [navigate, to])

  return <Outlet />
}
