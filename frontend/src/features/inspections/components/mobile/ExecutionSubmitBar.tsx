import { SpinLoading } from 'antd-mobile'
import type { CSSProperties } from 'react'

interface Props {
  pendingCount: number
  isPending: boolean
  ratedCount: number
  totalCriteria: number
  onSubmit: () => void
}

/** Thanh gửi kính mờ dưới cùng: nút chính ngắn gọn, phần giải thích nằm ở dòng chú thích. */
export function ExecutionSubmitBar({ pendingCount, isPending, ratedCount, totalCriteria, onSubmit }: Props) {
  const remaining = totalCriteria - ratedCount
  const caption =
    pendingCount > 0
      ? `Chờ tải lên ${pendingCount} tệp trước khi gửi`
      : remaining > 0
        ? `Còn ${remaining} tiêu chí chưa chấm`
        : `Đã chấm đủ ${totalCriteria} tiêu chí`

  return (
    <div className="ios-submit">
      <div className="ios-submit__inner">
        <button
          type="button"
          className="ios-submit__button"
          disabled={pendingCount > 0 || isPending}
          onClick={onSubmit}
        >
          {isPending ? (
            <SpinLoading color="white" style={{ '--size': '22px', display: 'inline-flex' } as CSSProperties} />
          ) : (
            'Gửi kết quả'
          )}
        </button>
        <div className="ios-submit__caption">{caption}</div>
      </div>
    </div>
  )
}
