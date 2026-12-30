import dayjs from 'dayjs'
import type { PlanAssignmentResponse, PlanResponse } from '@/features/inspections/inspection.types'

export interface InspectorLoad {
  id: number
  name: string
  total: number
  submitted: number
}

const isSubmitted = (a: PlanAssignmentResponse) =>
  a.inspectionStatus === 'SUBMITTED' || a.inspectionStatus === 'AWAITING_ACK' || a.inspectionStatus === 'COMPLETED'

/** Số nhà hàng giao cho từng chuyên viên, người nhiều việc đứng trước; phiếu đã huỷ không tính. */
export function inspectorLoads(assignments: readonly PlanAssignmentResponse[]): InspectorLoad[] {
  const loads = new Map<number, InspectorLoad>()
  for (const a of assignments) {
    if (a.inspectionStatus === 'CANCELLED') continue
    const load = loads.get(a.inspectorId) ?? { id: a.inspectorId, name: a.inspectorName ?? `#${a.inspectorId}`, total: 0, submitted: 0 }
    load.total += 1
    if (isSubmitted(a)) load.submitted += 1
    loads.set(a.inspectorId, load)
  }
  return [...loads.values()].sort((x, y) => y.total - x.total || x.name.localeCompare(y.name, 'vi'))
}

/** Điều người duyệt cần biết trước khi bấm duyệt; rỗng khi kế hoạch đã duyệt. */
export function planWarnings(plan: PlanResponse, today = dayjs().format('YYYY-MM-DD')): string[] {
  if (plan.status === 'APPROVED') return []
  const warnings: string[] = []
  if (plan.endDate < today) warnings.push('Hạn hoàn thành của kế hoạch đã qua.')
  const { pastScheduled, total } = plan.progress
  if (pastScheduled > 0) warnings.push(`${pastScheduled}/${total} nhà hàng có ngày dự kiến đã qua, duyệt lúc này thì phiếu trễ lịch ngay.`)
  return warnings
}

/** Các dòng chưa tạo được phiếu (server kiểm tra); còn dòng nào thì chưa duyệt, chưa gửi duyệt được. */
export const blockedAssignments = (plan: PlanResponse) => (plan.assignments ?? []).filter((a) => a.issue)

/** Nhãn lịch của một dòng phân công chưa nộp. */
export function assignmentTiming(a: PlanAssignmentResponse, plan: PlanResponse, today = dayjs().format('YYYY-MM-DD')): string | undefined {
  if (isSubmitted(a) || a.inspectionStatus === 'CANCELLED') return undefined
  if (plan.status === 'APPROVED' && (a.deadline ?? plan.endDate) < today) return 'Trễ hạn'
  if (a.scheduledDate && a.scheduledDate < today) return 'Đã qua ngày'
  return undefined
}

/** Nhóm nhà hàng trong chi tiết kế hoạch đã duyệt. */
export type AssignmentFilter = 'ALL' | 'LATE' | 'OUTSTANDING' | 'SUBMITTED'

/** Chia nhà hàng theo việc còn lại; phiếu đã huỷ chỉ nằm ở "Tất cả". Nhà hàng trễ hạn luôn đứng đầu, còn lại giữ thứ tự kế hoạch. */
export function groupAssignments(plan: PlanResponse, today?: string): Record<AssignmentFilter, PlanAssignmentResponse[]> {
  const isLate = (a: PlanAssignmentResponse) => assignmentTiming(a, plan, today) === 'Trễ hạn'
  const rows = plan.assignments ?? []
  const all = [...rows.filter(isLate), ...rows.filter((a) => !isLate(a))]
  return {
    ALL: all,
    LATE: all.filter(isLate),
    OUTSTANDING: all.filter((a) => !isSubmitted(a) && a.inspectionStatus !== 'CANCELLED'),
    SUBMITTED: all.filter(isSubmitted),
  }
}
