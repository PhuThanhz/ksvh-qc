import type { ReactNode } from 'react'

interface Props {
  isOnline: boolean
  pendingCount: number
  isSyncing: boolean
  syncError?: string | null
  onRetry?: () => void
  status?: string
  cancelReason?: string
}

type Tone = 'warning' | 'danger' | 'success'

const TONE_COLOR: Record<Tone, string> = { warning: '#ff9500', danger: '#ff3b30', success: '#34c759' }
const TONE_ICON: Record<Tone, string> = { warning: '!', danger: '!', success: '✓' }

const STATUS_MESSAGE: Record<string, string> = {
  SUBMITTED: 'Phiếu chấm đã được nộp. Đang xử lý lỗi.',
  AWAITING_ACK: 'Phiếu không có lỗi. Chờ CHT xác nhận đã xem.',
  COMPLETED: 'Phiếu chấm đã hoàn thành.',
}

function Notice({ tone, title, detail, action }: { tone: Tone; title: string; detail?: string; action?: ReactNode }) {
  return (
    <div role="status" className="ios-card ios-notice">
      <span className="ios-notice__icon" style={{ background: TONE_COLOR[tone] }} aria-hidden>
        {TONE_ICON[tone]}
      </span>
      <span className="ios-notice__text">
        {title}
        {detail && <span className="ios-notice__detail">{detail}</span>}
      </span>
      {action}
    </div>
  )
}

/** Thông báo ngoại tuyến / ảnh chờ tải (kèm lỗi + Thử lại) và trạng thái phiếu đã đóng, dạng một dòng gọn kiểu iOS. */
export function ExecutionStatusBanner({ isOnline, pendingCount, isSyncing, syncError, onRetry, status, cancelReason }: Props) {
  const closedMessage =
    status === 'CANCELLED' ? `Phiếu đã bị huỷ${cancelReason ? `: ${cancelReason}` : ''}.` : status ? STATUS_MESSAGE[status] : undefined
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
      {closedMessage && <Notice tone={status === 'CANCELLED' ? 'danger' : 'success'} title={closedMessage} />}
    </>
  )
}
