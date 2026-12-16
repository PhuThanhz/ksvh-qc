import { CheckCircleFilled, ClockCircleOutlined, SendOutlined } from '@ant-design/icons'

interface Props {
  pendingCount: number
  isPending: boolean
  ratedCount: number
  totalCriteria: number
  onSubmit: () => void
}

/** Thanh gửi kết quả dạng đảo kính nổi (Floating Capsule) chuẩn Apple Liquid Glass. */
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
        <div className="qc-submit-capsule__info">
          <span className={ready ? 'qc-submit-capsule__icon qc-submit-capsule__icon--ready' : 'qc-submit-capsule__icon'}>
            {ready ? <CheckCircleFilled /> : <ClockCircleOutlined />}
          </span>
          <div className="qc-submit-capsule__text">
            <div className="qc-submit-capsule__count">
              {ratedCount}/{totalCriteria} tiêu chí
            </div>
            <div className="qc-submit-capsule__sub">
              {pendingCount > 0
                ? `Đang đồng bộ ${pendingCount} tệp...`
                : ready
                  ? 'Sẵn sàng gửi biên bản'
                  : `Còn ${remaining} tiêu chí chưa chấm`}
            </div>
          </div>
        </div>

        <button
          type="button"
          className="qc-submit-capsule__btn"
          disabled={disabled}
          onClick={onSubmit}
        >
          <SendOutlined />
          <span>{isPending ? 'Đang gửi...' : 'Gửi kết quả'}</span>
        </button>
      </div>
    </div>
  )
}
