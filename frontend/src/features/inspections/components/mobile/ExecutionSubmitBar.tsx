import { CheckCircleFilled } from '@ant-design/icons'

interface Props {
  pendingCount: number
  isPending: boolean
  ratedCount: number
  totalCriteria: number
  onSubmit: () => void
}

/** Thanh gửi kết quả nổi ở đáy: số tiêu chí còn lại và nút gửi. */
export function ExecutionSubmitBar({
  pendingCount,
  isPending,
  ratedCount,
  totalCriteria,
  onSubmit,
}: Props) {
  const remaining = totalCriteria - ratedCount
  const ready = remaining === 0 && pendingCount === 0
  const disabled = pendingCount > 0 || isPending

  return (
    <div className="qc-submit-bar">
      <div className="qc-submit-capsule">
        <div className="qc-submit-capsule__text" role="status">
          <div className="qc-submit-capsule__count">
            {ready && <CheckCircleFilled className="qc-submit-capsule__ready" aria-hidden="true" />}
            {remaining > 0 ? `Còn ${remaining} tiêu chí` : 'Đã chấm đủ'}
          </div>
          {pendingCount > 0 && <div className="qc-submit-capsule__sub">Đang tải {pendingCount} tệp…</div>}
        </div>
        <button type="button" className="qc-submit-capsule__btn" disabled={disabled} onClick={onSubmit}>
          {isPending ? 'Đang gửi…' : 'Gửi kết quả'}
        </button>
      </div>
    </div>
  )
}
