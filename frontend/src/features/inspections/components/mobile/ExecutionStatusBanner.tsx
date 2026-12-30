import type { ReactNode } from 'react'

interface Props {
  isOnline: boolean
  pendingCount: number
  isSyncing: boolean
  syncError?: string | null
  onRetry?: () => void
}

type Tone = 'warning' | 'danger'

const TONE_COLOR: Record<Tone, string> = { warning: '#ff9500', danger: '#ff3b30' }

function Notice({ tone, title, detail, action }: { tone: Tone; title: string; detail?: string; action?: ReactNode }) {
  return (
    <div role="status" className="ios-card ios-notice">
      <span className="ios-notice__icon" style={{ background: TONE_COLOR[tone] }} aria-hidden>
        !
      </span>
      <span className="ios-notice__text">
        {title}
        {detail && <span className="ios-notice__detail">{detail}</span>}
      </span>
      {action}
    </div>
  )
}

/** Thông báo ngoại tuyến / ảnh chờ tải (kèm lỗi + Thử lại), dạng một dòng gọn kiểu iOS. */
export function ExecutionStatusBanner({ isOnline, pendingCount, isSyncing, syncError, onRetry }: Props) {
  const failed = isOnline && pendingCount > 0 && !!syncError && !isSyncing
  const showSync = !isOnline || pendingCount > 0

  const title = !isOnline
    ? 'Đang ngoại tuyến'
    : failed
      ? `Chưa tải lên được ${pendingCount} tệp`
      : `Đang tải lên ${pendingCount} tệp…`
  const detail = !isOnline
    ? pendingCount > 0
      ? `${pendingCount} tệp sẽ tự tải lên khi có mạng.`
      : 'Kết quả vẫn được lưu nháp trên máy.'
    : failed
      ? (syncError ?? undefined)
      : undefined

  return (
    <>
      {showSync && (
        <Notice
          tone={failed ? 'danger' : 'warning'}
          title={title}
          detail={detail}
          action={
            isOnline && pendingCount > 0 && onRetry ? (
              <button type="button" className="ios-notice__action" disabled={isSyncing} onClick={onRetry}>
                {isSyncing ? 'Đang thử…' : 'Thử lại'}
              </button>
            ) : undefined
          }
        />
      )}
    </>
  )
}
