import { CloudSyncOutlined } from '@ant-design/icons'
import { Button } from 'antd'
import type { ReactNode } from 'react'
import { ErrorCode } from '@/components/feedback/ErrorCode'

type ErrorKind = 403 | 404 | 500 | 'error'

const DEFAULTS: Record<ErrorKind, { title: string; description: string }> = {
  403: { title: 'Bạn chưa có quyền xem mục này', description: 'Nhờ Quản trị hệ thống cấp quyền nếu cần.' },
  404: { title: 'Không tìm thấy', description: 'Dữ liệu bạn tìm không còn hoặc đường dẫn đã đổi.' },
  500: { title: 'Trang này đang gặp sự cố', description: 'Vui lòng thử lại sau ít phút.' },
  error: { title: 'Chưa tải được dữ liệu', description: 'Kiểm tra kết nối mạng rồi thử lại.' },
}

export interface ErrorStateProps {
  kind?: ErrorKind
  title?: string
  description?: ReactNode
  onRetry?: () => void
  extra?: ReactNode
}

/** Lỗi nằm trong một vùng của trang (bảng, ngăn kéo, nội dung). Lỗi cả màn hình dùng ErrorPage. */
export function ErrorState({ kind = 'error', title, description, onRetry, extra }: ErrorStateProps) {
  const d = DEFAULTS[kind]
  return (
    <div className="error-state" role="alert">
      {kind === 'error' ? <CloudSyncOutlined className="error-state__icon" aria-hidden /> : <ErrorCode code={kind} />}
      <h2 className="error-state__title">{title ?? d.title}</h2>
      <div className="error-state__text">{description ?? d.description}</div>
      <div className="error-state__actions">
        {extra ?? (onRetry && <Button type="primary" onClick={onRetry}>Thử lại</Button>)}
      </div>
    </div>
  )
}
