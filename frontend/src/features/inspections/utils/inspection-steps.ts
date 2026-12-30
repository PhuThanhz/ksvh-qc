import type { FindingStatus } from '@/features/inspections/finding.types'
import type { InspectionItemResponse, InspectionResponse } from '@/features/inspections/inspection.types'

export type StepState = 'done' | 'current' | 'todo' | 'stopped'

export interface InspectionStep {
  key: 'assigned' | 'accepted' | 'started' | 'submitted' | 'resolution' | 'completed'
  title: string
  state: StepState
  at?: string | null
  who?: string | null
  note?: string
}

const FINISHED: readonly string[] = ['CLOSED', 'DISMISSED'] satisfies FindingStatus[]

/** Số lỗi của phiếu và số lỗi đã xử lý xong (đã đóng hoặc được bỏ). */
export function findingProgress(items: readonly InspectionItemResponse[]) {
  const findings = items.filter((i) => i.findingId && i.findingStatus)
  return { total: findings.length, finished: findings.filter((i) => FINISHED.includes(i.findingStatus!)).length }
}

/** Bước đang chờ làm, theo trạng thái phiếu; phiếu huỷ dừng ở bước chưa làm đầu tiên. */
function currentIndex(ins: InspectionResponse): number {
  switch (ins.status) {
    case 'ASSIGNED':
      return ins.acceptedAt ? 2 : 1
    case 'IN_PROGRESS':
      return 3
    case 'SUBMITTED':
    case 'AWAITING_ACK':
      return 4
    case 'COMPLETED':
      return 6
    default:
      return ins.checkinAt ? 3 : ins.acceptedAt ? 2 : 1
  }
}

/**
 * Các bước của một phiếu theo sơ đồ "Luồng trạng thái Kế hoạch – Tiêu chí" (25/09/2026):
 * duyệt phân công → bắt đầu chấm → nộp → xử lý lỗi (hoặc cơ sở xác nhận khi không có lỗi) → hoàn thành.
 * Bước "Nhận phiếu" là của phần mềm, sơ đồ không có.
 */
export function inspectionSteps(ins: InspectionResponse, items: readonly InspectionItemResponse[]): InspectionStep[] {
  const { total, finished } = findingProgress(items)
  const scored = ins.passedCriteria + ins.failedCriteria + ins.naCriteria
  const verification = ins.inspectionType === 'VERIFICATION'
  const hasFindings = ins.status === 'SUBMITTED' || total > 0
  const steps: Omit<InspectionStep, 'state'>[] = [
    { key: 'assigned', title: ins.planId ? 'Đã duyệt phân công' : 'Đã phân công', at: ins.createdAt },
    { key: 'accepted', title: 'Nhận phiếu', at: ins.acceptedAt, who: ins.inspectorName },
    { key: 'started', title: 'Bắt đầu chấm QC', at: ins.checkinAt, who: ins.inspectorName },
    {
      key: 'submitted', title: 'Nộp biên bản', at: ins.submittedAt, who: ins.inspectorName,
      note: ins.status === 'IN_PROGRESS' ? `Đã chấm ${scored}/${ins.totalCriteria} tiêu chí` : undefined,
    },
    hasFindings
      ? { key: 'resolution', title: 'Xử lý lỗi', note: total > 0 ? `${finished}/${total} lỗi đã xong` : undefined }
      : { key: 'resolution', title: 'Cơ sở xác nhận đã xem', at: ins.acknowledgedAt },
    { key: 'completed', title: 'Hoàn thành', at: ins.completedAt },
  ]
  const current = currentIndex(ins)
  return steps
    .map((s, i): InspectionStep => ({
      ...s,
      state: i < current ? 'done' : i > current ? 'todo' : ins.status === 'CANCELLED' ? 'stopped' : 'current',
    }))
    // Phiếu kiểm tra khắc phục nộp là xong, không qua bước xử lý lỗi
    .filter((s) => !(verification && s.key === 'resolution'))
}
