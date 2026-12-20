import { PrintFailedItems } from '@/features/inspections/components/print/PrintFailedItems'
import { INSPECTION_STATUS_META } from '@/features/inspections/constants/status'
import { INSPECTION_KIND_LABEL, INSPECTION_MODE_LABEL, LOCATION_STATUS_META, type InspectionResponse } from '@/features/inspections/inspection.types'
import { formatInspectionDuration, getComplianceGrade } from '@/features/inspections/utils/inspection-metrics'
import { formatDate, formatDateTime } from '@/utils/format-date'

/** Biên bản khổ A4: đen trắng là chính để in máy nào cũng rõ, màu đỏ chỉ dành cho kết quả không đạt. */
export function InspectionPrintDocument({ inspection: ins }: { inspection: InspectionResponse }) {
  const score = ins.submittedAt ? (ins.adjustedComplianceScore ?? ins.complianceScore) : null
  const grade = getComplianceGrade(score, ins.maxRiskLevel)
  const failedItems = (ins.items ?? []).filter((it) => it.result === 'FAIL')
  const distance = ins.checkinDistanceM ? `, cách ${Math.round(ins.checkinDistanceM)} m` : ''

  const info: [string, string][] = [
    ['Chuyên viên kiểm tra', ins.inspectorName || '—'],
    ['Loại kiểm tra', `${INSPECTION_KIND_LABEL[ins.inspectionType]}, ${INSPECTION_MODE_LABEL[ins.inspectionMode].toLowerCase()}`],
    ['Bắt đầu', formatDateTime(ins.checkinAt)],
    ['Nộp phiếu', formatDateTime(ins.submittedAt)],
    ['Thời lượng', formatInspectionDuration(ins.checkinAt, ins.submittedAt)],
    ['Vị trí khi bắt đầu', ins.locationStatus ? `${LOCATION_STATUS_META[ins.locationStatus].label}${distance}` : '—'],
  ]
  const results: { label: string; value: string; bad?: boolean }[] = [
    { label: 'Điểm tuân thủ', value: score == null ? '—' : `${score.toLocaleString('vi-VN')}%` },
    { label: 'Xếp hạng', value: grade.short, bad: grade.grade === 'FAIL' },
    { label: 'Mức rủi ro cao nhất', value: ins.maxRiskLevel ?? 'Không có', bad: ins.maxRiskLevel === 'M4' },
    { label: 'Tổng điểm rủi ro', value: String(ins.totalRiskScore) },
  ]

  return (
    <article className="print-doc">
      <header className="print-doc__top">
        <div className="print-doc__org">
          <img src="/logo.svg" alt="" />
          <div>
            <strong>Phòng Kiểm soát Vận hành</strong>
            <span>KSVH QC</span>
          </div>
        </div>
        <dl className="print-doc__ref">
          <dt>Số phiếu</dt><dd>{ins.code}</dd>
          <dt>Ngày</dt><dd>{formatDate(ins.submittedAt || ins.createdAt)}</dd>
          <dt>Trạng thái</dt><dd>{INSPECTION_STATUS_META[ins.status].label}</dd>
        </dl>
      </header>

      <div className="print-doc__title">
        <h1>Biên bản kiểm tra nhà hàng</h1>
        <p className="print-doc__restaurant">{ins.restaurantName || '—'}</p>
        <p>{ins.templateName ?? ins.topicNames.join(', ')}</p>
      </div>

      <section>
        <h2>Thông tin kiểm tra</h2>
        <dl className="print-doc__info">
          {info.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
      </section>

      <section>
        <h2>Kết quả</h2>
        <dl className="print-doc__results">
          {results.map((r) => <div key={r.label}><dt>{r.label}</dt><dd className={r.bad ? 'is-bad' : undefined}>{r.value}</dd></div>)}
        </dl>
        <p className="print-doc__summary">
          Đã kiểm tra {ins.totalCriteria} tiêu chí: {ins.passedCriteria} đạt, {ins.failedCriteria} không đạt, {ins.naCriteria} không áp dụng.
          {ins.maxRiskLevel === 'M4' && ' Phiếu có vi phạm mức M4 nên xếp loại Không đạt, không phụ thuộc điểm tuân thủ.'}
        </p>
      </section>

      <PrintFailedItems items={failedItems} />

      {ins.notes && (
        <section>
          <h2>Ghi chú của chuyên viên</h2>
          <p className="print-doc__notes">{ins.notes}</p>
        </section>
      )}

      {/* Để trống cho nhà hàng tự ghi, không viết sẵn lời đồng ý thay họ */}
      <section className="print-doc__opinion">
        <h2>Ý kiến của nhà hàng</h2>
        <div /><div /><div />
      </section>

      <section className="print-doc__signs">
        {[['Đại diện nhà hàng', ''], ['Chuyên viên kiểm tra', ins.inspectorName ?? '']].map(([role, name]) => (
          <div key={role}>
            <strong>{role}</strong>
            <span>Ký và ghi rõ họ tên</span>
            <p>{name}</p>
          </div>
        ))}
      </section>
    </article>
  )
}
