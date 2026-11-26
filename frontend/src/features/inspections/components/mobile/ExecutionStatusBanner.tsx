import type { CSSProperties } from 'react'

interface Props {
  isOnline: boolean
  pendingCount: number
  isSyncing: boolean
  status?: string
  cancelReason?: string
}

const STATUS_MESSAGE: Record<string, string> = {
  SUBMITTED: 'Phiếu chấm đã được nộp. Đang xử lý lỗi.',
  AWAITING_ACK: 'Phiếu không có lỗi. Chờ CHT xác nhận đã xem.',
  COMPLETED: 'Phiếu chấm đã hoàn thành.',
}

const bannerStyle = (tone: 'warning' | 'success' | 'danger'): CSSProperties => ({
  padding: '8px 12px',
  marginBottom: 10,
  borderRadius: 'var(--radius-md)',
  fontSize: 13,
  fontWeight: 600,
  color: `var(--app-${tone})`,
  background: `var(--app-${tone}-bg)`,
  border: `1px solid var(--app-${tone}-border)`,
})

/** Băng offline / ảnh chờ tải và băng trạng thái phiếu đã đóng (chỉ đọc). */
export function ExecutionStatusBanner({ isOnline, pendingCount, isSyncing, status, cancelReason }: Props) {
  const closedMessage =
    status === 'CANCELLED' ? `Phiếu đã bị huỷ${cancelReason ? `: ${cancelReason}` : ''}.` : status ? STATUS_MESSAGE[status] : undefined

  return (
    <>
      {(!isOnline || pendingCount > 0) && (
        <div role="status" style={bannerStyle('warning')}>
          {!isOnline ? '⚠ Đang offline. ' : ''}
          {pendingCount > 0
            ? `Còn ${pendingCount} tệp chờ tải lên.${isSyncing ? ' Đang đồng bộ...' : ''}`
            : 'Dữ liệu được lưu nháp an toàn.'}
        </div>
      )}
      {closedMessage && <div style={bannerStyle(status === 'CANCELLED' ? 'danger' : 'success')}>{closedMessage}</div>}
    </>
  )
}
