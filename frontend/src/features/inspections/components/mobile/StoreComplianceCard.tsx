import { RightOutlined } from '@ant-design/icons'
import { Link } from 'react-router'
import type { InspectionResponse } from '@/features/inspections/inspection.types'
import { formatDate } from '@/utils/format-date'
import { formatDecimal } from '@/utils/format-number'

const scoreOf = (i: InspectionResponse) => i.adjustedComplianceScore ?? i.complianceScore

/** Điểm tuân thủ của lần kiểm tra gần nhất đã chấm xong, bấm để mở biên bản. */
export function StoreComplianceCard({ inspections }: { inspections: InspectionResponse[] }) {
  const latest = inspections
    .filter((i) => i.status !== 'CANCELLED' && i.submittedAt && scoreOf(i) != null)
    .sort((a, b) => b.submittedAt!.localeCompare(a.submittedAt!))[0]

  return (
    <section className="qc-widget" aria-labelledby="qc-store-score">
      <div className="qc-store-head">
        <h2 id="qc-store-score">Điểm tuân thủ gần nhất</h2>
      </div>
      {latest ? (
        <Link className="qc-store-score" to={`/qc/execute/${latest.id}`} state={{ returnTo: '/qc' }}>
          <strong>{formatDecimal(Number(scoreOf(latest)))}<small>%</small></strong>
          <span className="qc-list__body">
            <span className="qc-agenda__name">{latest.restaurantName}</span>
            <span className="qc-agenda__template">
              {formatDate(latest.submittedAt)} · {latest.failedCriteria > 0 ? `${latest.failedCriteria} lỗi` : 'Không có lỗi'}
            </span>
          </span>
          <RightOutlined className="qc-list__chevron" aria-hidden="true" />
        </Link>
      ) : <p className="qc-store-empty">Chưa có lần kiểm tra nào được chấm xong.</p>}
    </section>
  )
}
