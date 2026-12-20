import type { InspectionItemResponse, InspectionResponse } from '@/features/inspections/inspection.types'
import { INSPECTION_KIND_LABEL, INSPECTION_MODE_LABEL } from '@/features/inspections/inspection.types'
import { formatDate } from '@/utils/format-date'
import { formatDecimal } from '@/utils/format-number'
import { RestaurantLogo } from './RestaurantLogo'

const STATUS: Record<InspectionResponse['status'], { label: string; tone: string }> = {
  ASSIGNED: { label: 'Chưa chấm', tone: 'blue' },
  IN_PROGRESS: { label: 'Đang chấm', tone: 'blue' },
  SUBMITTED: { label: 'Đang xử lý lỗi', tone: 'purple' },
  AWAITING_ACK: { label: 'Chờ xác nhận', tone: 'orange' },
  COMPLETED: { label: 'Hoàn thành', tone: 'green' },
  CANCELLED: { label: 'Đã huỷ', tone: 'gray' },
}

interface Props {
  inspection: InspectionResponse
  items?: InspectionItemResponse[]
  showInspector: boolean
}

/** Tóm tắt biên bản: nhà hàng, điểm tuân thủ, số tiêu chí theo kết quả và thông tin lần kiểm tra. */
export function ReportSummaryCard({ inspection: i, items, showInspector }: Props) {
  const status = STATUS[i.status]
  const rawScore = i.adjustedComplianceScore ?? i.complianceScore
  const score = rawScore == null ? null : Number(rawScore)
  const tone = score == null ? 'gray' : score >= 85 ? 'green' : score >= 70 ? 'orange' : 'red'
  const count = (result: InspectionItemResponse['result']) => items?.filter((item) => item.result === result).length ?? 0
  const facts = [
    ['Loại', INSPECTION_KIND_LABEL[i.inspectionType]],
    ['Hình thức', INSPECTION_MODE_LABEL[i.inspectionMode]],
    ['Mẫu phiếu', i.topicNames?.length ? i.topicNames.join(', ') : i.templateName],
    ['Ngày chấm', i.submittedAt ? formatDate(i.submittedAt) : null],
    ['Người chấm', showInspector ? i.inspectorName : null],
    ['Lý do huỷ', i.cancelReason],
  ].filter(([, value]) => value)

  return (
    <section className="qc-widget qc-report-summary">
      <div className="qc-card__place">
        <RestaurantLogo name={i.restaurantName} />
        <div className="qc-card__place-info">
          <h2 className="qc-card__title">{i.restaurantName}</h2>
          <span className={`qc-status qc-tone--${status.tone}`}>{status.label}</span>
        </div>
      </div>

      {score != null && (
        <div className="qc-report-summary__score">
          <span>Điểm tuân thủ</span>
          <strong className={`qc-card__score qc-tone--${tone}`}>{formatDecimal(score)}<small>%</small></strong>
          <div className="qc-meter" aria-hidden="true">
            <div className={`qc-meter__fill qc-meter__fill--${tone}`} style={{ width: `${Math.min(100, score)}%` }} />
          </div>
        </div>
      )}
      {items && items.length > 0 && (
        <dl className="qc-report-summary__counts">
          <div><dt>Đạt</dt><dd>{count('PASS')}</dd></div>
          <div><dt>Không đạt</dt><dd className={count('FAIL') > 0 ? 'qc-report-summary__fail' : undefined}>{count('FAIL')}</dd></div>
          <div><dt>N/A</dt><dd>{count('NA')}</dd></div>
        </dl>
      )}
      <dl className="qc-report-summary__facts">
        {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
    </section>
  )
}
