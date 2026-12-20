import { CloseCircleFilled, WarningFilled } from '@ant-design/icons'
import { blockedAssignments, inspectorLoads, planWarnings } from '@/features/inspections/components/planReview.utils'
import { PlanProgressCell } from '@/features/inspections/components/PlanProgressCell'
import type { PlanResponse } from '@/features/inspections/inspection.types'
import { formatDate } from '@/utils/format-date'

/** Tóm tắt để duyệt và theo dõi: điều đang chặn, cảnh báo, số nhà hàng / tiến độ, việc của từng chuyên viên. */
export function PlanOverview({ plan }: { plan: PlanResponse }) {
  const assignments = plan.assignments ?? []
  const loads = inspectorLoads(assignments)
  const withOldFindings = assignments.filter((a) => a.priorUnresolvedCount > 0).length
  const warnings = planWarnings(plan)
  const blocked = blockedAssignments(plan)
  const approved = plan.status === 'APPROVED'
  const pending = plan.status === 'PENDING_APPROVAL'
  return (
    <div className="plan-overview">
      {blocked.length > 0 && (
        <div className="plan-overview__alert plan-overview__alert--danger" role="alert">
          <CloseCircleFilled aria-hidden="true" />
          <div>
            <p><b>Chưa {pending ? 'duyệt' : 'gửi duyệt'} được: {blocked.length}/{assignments.length} nhà hàng không tạo được phiếu.</b></p>
            <p>{pending ? 'Từ chối để người lập sửa các dòng có chữ đỏ bên dưới rồi gửi lại.' : 'Sửa các dòng có chữ đỏ bên dưới rồi gửi duyệt.'}</p>
          </div>
        </div>
      )}
      {warnings.length > 0 && (
        <div className="plan-overview__alert" role="alert">
          <WarningFilled aria-hidden="true" />
          <div>
            {warnings.map((w) => <p key={w}>{w}</p>)}
            {pending && blocked.length === 0 && <p>Nên từ chối kèm lý do để người lập xếp lại ngày.</p>}
          </div>
        </div>
      )}
      {plan.rejectionReason && (
        <div className="plan-overview__alert plan-overview__alert--danger"><div><p><b>Lý do từ chối:</b> {plan.rejectionReason}</p></div></div>
      )}

      <div className="plan-overview__facts">
        <div>
          <span>{approved ? 'Tiến độ' : 'Phạm vi'}</span>
          <PlanProgressCell plan={plan} />
        </div>
        <div><span>Hạn hoàn thành</span><b>{formatDate(plan.endDate)}</b></div>
        <div>
          <span>Chuyên viên</span>
          <b>{loads.length === 1 ? loads[0]!.name : `${loads.length} người`}</b>
        </div>
        <div>
          <span>Lỗi cũ chưa xử lý</span>
          <b>{withOldFindings > 0 ? `${withOldFindings} nhà hàng` : 'Không có'}</b>
        </div>
      </div>

      {loads.length > 1 && (
        <ul className="plan-overview__loads" aria-label="Số nhà hàng của từng chuyên viên">
          {loads.map((l) => (
            <li key={l.id}>{l.name} <b>{approved ? `${l.submitted}/${l.total}` : l.total}</b></li>
          ))}
        </ul>
      )}

      {plan.notes && <p className="plan-overview__note"><b>Ghi chú:</b> {plan.notes}</p>}
    </div>
  )
}
