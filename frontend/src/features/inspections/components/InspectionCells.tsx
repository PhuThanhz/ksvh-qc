import type { InspectionResponse } from '@/features/inspections/inspection.types'
import { getComplianceGrade, inspectionLateDays } from '@/features/inspections/utils/inspection-metrics'
import { formatDate } from '@/utils/format-date'

/** Điểm dùng để hiển thị và xếp hạng; chỉ có sau khi nộp phiếu, ưu tiên điểm sau khiếu nại. */
const finalScore = (r: InspectionResponse) => (r.submittedAt ? (r.adjustedComplianceScore ?? r.complianceScore) : null)

/** Hạng của phiếu đã nộp (A, B, C hoặc Không đạt). */
export function InspectionGradeCell({ inspection: r }: { inspection: InspectionResponse }) {
  const score = finalScore(r)
  if (score == null) return <span className="plan-cell-sub">—</span>
  const grade = getComplianceGrade(score, r.maxRiskLevel)
  return <span className={`inspection-result__grade inspection-result__grade--${grade.color}`}>{grade.short}</span>
}

/** Điểm chấm: phiếu đã nộp hiện điểm sau khiếu nại, kèm số tiêu chí không đạt và mức rủi ro cao nhất. */
export function InspectionResultCell({ inspection: r }: { inspection: InspectionResponse }) {
  const score = finalScore(r)
  // Phiếu chấm dở: điểm chưa có ý nghĩa, chỉ báo đã chấm được bao nhiêu
  if (!r.submittedAt) {
    const rated = r.passedCriteria + r.failedCriteria + r.naCriteria
    if (rated === 0) return <span className="plan-cell-sub">Chưa chấm</span>
    return (
      <div className="inspection-result">
        <div>Đã chấm {rated}/{r.totalCriteria}</div>
        {r.failedCriteria > 0 && <div className="plan-cell-sub">{r.failedCriteria} không đạt</div>}
      </div>
    )
  }
  if (score == null) return <span className="plan-cell-sub">Không có điểm</span>
  return (
    <div className="inspection-result">
      <b>{score.toLocaleString('vi-VN')}%</b>
      {r.failedCriteria > 0 && (
        <div className="plan-cell-sub">
          {r.failedCriteria} không đạt{r.maxRiskLevel && ` · ${r.maxRiskLevel}`}
        </div>
      )}
    </div>
  )
}

/** Ngày đáng quan tâm của phiếu: đã nộp → ngày nộp; chưa nộp → hạn chấm và số ngày trễ. */
export function InspectionDateCell({ inspection: r, compact = false }: { inspection: InspectionResponse; compact?: boolean }) {
  const lateDays = inspectionLateDays(r)
  // Gọn: chỉ một dòng, đang trễ thì báo số ngày trễ thay cho hạn
  if (compact && lateDays > 0) return <div className="inspection-result plan-progress__late">Trễ {lateDays} ngày</div>
  return (
    <div className="inspection-result">
      {r.submittedAt ? `Nộp ${formatDate(r.submittedAt)}` : r.dueDate ? `Hạn ${formatDate(r.dueDate)}` : `Tạo ${formatDate(r.createdAt)}`}
      {lateDays > 0 && <div className="plan-progress__late">Trễ {lateDays} ngày</div>}
    </div>
  )
}
