import { useEffect, type ReactNode } from 'react'
import { ErrorCode } from '@/components/feedback/ErrorCode'

export type ErrorPageKind = 403 | 404 | 500 | 'offline' | 'reload' | 'startup'

const CONTENT: Record<ErrorPageKind, { title: string; description: string }> = {
  403: { title: 'Bạn chưa có quyền xem trang này', description: 'Cần dùng trang này thì nhờ Quản trị hệ thống cấp quyền cho tài khoản của bạn.' },
  404: { title: 'Không tìm thấy trang này', description: 'Đường dẫn có thể đã đổi hoặc bị gõ sai.' },
  500: { title: 'Trang này đang gặp sự cố', description: 'Tải lại trang để thử lần nữa. Nếu\u00a0vẫn\u00a0lỗi, báo Quản trị hệ thống.' },
  offline: { title: 'Mất kết nối mạng', description: 'Kiểm tra Wi-Fi hoặc dữ\u00a0liệu\u00a0di\u00a0động rồi thử lại.' },
  reload: { title: 'Cần tải lại ứng dụng', description: 'Ứng dụng vừa có bản mới hoặc đường truyền bị ngắt giữa chừng.' },
  startup: { title: 'Không mở được ứng dụng', description: 'Chưa kết nối được máy chủ. Thử lại sau ít phút.' },
}

export interface ErrorPageAction {
  label: string
  onClick: () => void
}

export interface ErrorPageProps {
  kind: ErrorPageKind
  description?: ReactNode
  /** Thông báo kỹ thuật, chỉ hiện khi người dùng bấm mở. */
  detail?: string
  /** Nút đầu tiên là hành động chính. Bỏ trống: một nút về trang chính. */
  actions?: ErrorPageAction[]
}

const goHome: ErrorPageAction = { label: 'Về trang chính', onClick: () => window.location.assign('/') }

/** Trang lỗi phủ cả màn hình, cùng nền sóng đêm với trang đăng nhập. Không dùng hook của router để chạy được cả khi app chưa khởi động. */
export function ErrorPage({ kind, description, detail, actions = [goHome] }: ErrorPageProps) {
  const { title, description: defaultDescription } = CONTENT[kind]

  useEffect(() => {
    const previous = document.title
    document.title = `${title} · KSVH QC`
    return () => { document.title = previous }
  }, [title])

  return (
    <main className="error-page" role="alert">
      <ErrorCode code={typeof kind === 'number' ? kind : undefined} />
      <h1 className="error-page__title">{title}</h1>
      <p className="error-page__text">{description ?? defaultDescription}</p>
      <div className="error-page__actions">
        {actions.map((action) => (
          <button key={action.label} type="button" className="error-page__btn" onClick={action.onClick}>{action.label}</button>
        ))}
      </div>
      {detail && (
        <details className="error-page__detail">
          <summary>Chi tiết lỗi</summary>
          <code>{detail}</code>
        </details>
      )}
    </main>
  )
}
