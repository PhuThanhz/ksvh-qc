import { describe, expect, it } from 'vitest'
import { assignmentTiming, blockedAssignments, groupAssignments, inspectorLoads, planWarnings } from '@/features/inspections/components/planReview.utils'
import type { PlanAssignmentResponse, PlanResponse } from '@/features/inspections/inspection.types'

const TODAY = '2026-12-20'
const row = (patch: Partial<PlanAssignmentResponse>) => ({ inspectorId: 1, inspectorName: 'An', ...patch }) as PlanAssignmentResponse
const plan = (patch: Partial<PlanResponse>) =>
  ({ status: 'PENDING_APPROVAL', endDate: '2026-12-31', progress: { total: 18, submitted: 0, late: 0, pastScheduled: 0, started: 0, resolving: 0 }, ...patch }) as PlanResponse

describe('planReview.utils', () => {
  it('đếm việc từng chuyên viên, bỏ phiếu đã huỷ', () => {
    const loads = inspectorLoads([
      row({ inspectionStatus: 'COMPLETED' }),
      row({ inspectionStatus: 'CANCELLED' }),
      row({ inspectorId: 2, inspectorName: 'Bình' }),
      row({ inspectorId: 2, inspectorName: 'Bình', inspectionStatus: 'AWAITING_ACK' }),
    ])
    expect(loads).toEqual([
      { id: 2, name: 'Bình', total: 2, submitted: 1 },
      { id: 1, name: 'An', total: 1, submitted: 1 },
    ])
  })

  it('cảnh báo người duyệt khi lịch hoặc hạn đã qua, kế hoạch đã duyệt thì không', () => {
    expect(planWarnings(plan({}), TODAY)).toEqual([])
    const stale = { endDate: '2026-12-19', progress: { total: 18, submitted: 0, late: 0, pastScheduled: 16, started: 0, resolving: 0 } }
    expect(planWarnings(plan(stale), TODAY)).toHaveLength(2)
    expect(planWarnings(plan({ ...stale, status: 'APPROVED' }), TODAY)).toEqual([])
  })

  it('lọc ra các nhà hàng chưa tạo được phiếu', () => {
    const bad = row({ id: 2, issue: 'Mẫu phiếu của công ty khác' })
    expect(blockedAssignments(plan({ assignments: [row({ id: 1 }), bad] }))).toEqual([bad])
    expect(blockedAssignments(plan({}))).toEqual([])
  })

  it('nhãn trễ theo hạn riêng của nhà hàng, rồi mới tới hạn kế hoạch', () => {
    const running = plan({ status: 'APPROVED', endDate: '2026-12-19' })
    expect(assignmentTiming(row({ inspectionStatus: 'ASSIGNED' }), running, TODAY)).toBe('Trễ hạn')
    expect(assignmentTiming(row({ inspectionStatus: 'ASSIGNED', deadline: '2026-12-25' }), running, TODAY)).toBeUndefined()
    expect(assignmentTiming(row({ inspectionStatus: 'COMPLETED' }), running, TODAY)).toBeUndefined()
    expect(assignmentTiming(row({ scheduledDate: '2026-12-10' }), plan({}), TODAY)).toBe('Đã qua ngày')
  })

  it('nhóm nhà hàng: trễ hạn đứng đầu, phiếu huỷ chỉ nằm ở Tất cả', () => {
    const groups = groupAssignments(plan({
      status: 'APPROVED',
      assignments: [
        row({ id: 1, inspectionStatus: 'COMPLETED' }),
        row({ id: 2, inspectionStatus: 'ASSIGNED' }),
        row({ id: 3, inspectionStatus: 'IN_PROGRESS', deadline: '2026-12-10' }),
        row({ id: 4, inspectionStatus: 'CANCELLED', deadline: '2026-12-10' }),
      ],
    }), TODAY)
    const ids = (key: keyof typeof groups) => groups[key].map((a) => a.id)
    expect(ids('ALL')).toEqual([3, 1, 2, 4])
    expect(ids('LATE')).toEqual([3])
    expect(ids('OUTSTANDING')).toEqual([3, 2])
    expect(ids('SUBMITTED')).toEqual([1])
  })
})
