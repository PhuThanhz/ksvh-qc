import { CheckCircleFilled, DownOutlined, UpOutlined } from '@ant-design/icons'
import { useState } from 'react'
import { useAcknowledgeInspection } from '@/features/inspections/hooks/useAcknowledgeInspection'
import { useInspections } from '@/features/inspections/hooks/useInspectionData'
import { formatDate } from '@/utils/format-date'

/**
 * Biên bản không còn lỗi cần xử lý, đang chờ CHT xác nhận "đã xem" (DOMAIN_SPEC §4 bước 3).
 * Mặc định thu gọn thành 1 thanh nhỏ gọn kiểu Apple để không che mất danh sách lỗi vi phạm bên dưới.
 */
export function AckInspectionList() {
  const [expanded, setExpanded] = useState(false)
  const { data } = useInspections({ status: 'AWAITING_ACK', page: 0, size: 100 })
  const { confirmRead, isPending } = useAcknowledgeInspection()
  const items = data?.items ?? []

  if (items.length === 0) return null

  return (
    <div className="qc-ack-banner">
      <button
        type="button"
        className="qc-ack-banner__head"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
      >
        <span className="qc-ack-banner__icon">
          <CheckCircleFilled />
        </span>
        <span className="qc-ack-banner__text">
          <strong>{data?.totalItems ?? items.length} biên bản</strong> chờ bạn xác nhận
        </span>
        <span className="qc-ack-banner__toggle">
          {expanded ? 'Thu gọn' : 'Mở xem'}
          {expanded ? <UpOutlined style={{ fontSize: 10 }} /> : <DownOutlined style={{ fontSize: 10 }} />}
        </span>
      </button>

      {expanded && (
        <div className="qc-ack-banner__list">
          {items.map((ins) => (
            <div key={ins.id} className="qc-ack-row">
              <div className="qc-ack-row__info">
                <div className="qc-ack-row__name">{ins.restaurantName}</div>
                <div className="qc-ack-row__meta">
                  {ins.code} · {ins.passedCriteria}/{ins.totalCriteria} đạt
                  {ins.submittedAt ? ` · ${formatDate(ins.submittedAt)}` : ''}
                </div>
              </div>
              <button
                type="button"
                className="qc-ack-row__btn"
                disabled={isPending}
                onClick={() => void confirmRead(ins)}
              >
                Xác nhận
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
