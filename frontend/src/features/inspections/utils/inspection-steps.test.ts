import { describe, expect, it } from 'vitest'
import { inspectionSteps } from '@/features/inspections/utils/inspection-steps'
import type { InspectionItemResponse, InspectionResponse } from '@/features/inspections/inspection.types'

const ins = (patch: Partial<InspectionResponse>) =>
  ({ status: 'ASSIGNED', inspectionType: 'PERIODIC', planId: 1, totalCriteria: 70, passedCriteria: 0, failedCriteria: 0, naCriteria: 0, ...patch }) as InspectionResponse
const finding = (findingStatus: string, findingId = 1) => ({ findingId, findingStatus }) as InspectionItemResponse
const at = (steps: ReturnType<typeof inspectionSteps>, state: string) => steps.filter((s) => s.state === state).map((s) => s.key)

describe('inspectionSteps', () => {
  it('phiếu mới giao chờ nhận, nhận rồi thì chờ bắt đầu chấm', () => {
    expect(at(inspectionSteps(ins({}), []), 'current')).toEqual(['accepted'])
    expect(at(inspectionSteps(ins({ acceptedAt: '2026-12-01T00:00:00Z' }), []), 'current')).toEqual(['started'])
  })

  it('đang chấm: hiện số tiêu chí đã chấm ở bước nộp', () => {
    const step = inspectionSteps(ins({ status: 'IN_PROGRESS', passedCriteria: 12, failedCriteria: 1 }), []).find((s) => s.state === 'current')
    expect(step).toMatchObject({ key: 'submitted', note: 'Đã chấm 13/70 tiêu chí' })
  })

  it('đã nộp có lỗi: dừng ở xử lý lỗi, lỗi được bỏ cũng tính là xong', () => {
    const step = inspectionSteps(ins({ status: 'SUBMITTED' }), [finding('CLOSED'), finding('DISMISSED', 2), finding('APPEALED', 3)])
      .find((s) => s.state === 'current')
    expect(step).toMatchObject({ key: 'resolution', title: 'Xử lý lỗi', note: '2/3 lỗi đã xong' })
  })

  it('không có lỗi: chờ cơ sở xác nhận rồi hoàn thành', () => {
    expect(inspectionSteps(ins({ status: 'AWAITING_ACK' }), []).find((s) => s.state === 'current')?.title).toBe('Cơ sở xác nhận đã xem')
    expect(at(inspectionSteps(ins({ status: 'COMPLETED' }), []), 'done')).toHaveLength(6)
  })

  it('phiếu huỷ dừng ở bước chưa làm; phiếu kiểm tra khắc phục không có bước xử lý lỗi', () => {
    expect(at(inspectionSteps(ins({ status: 'CANCELLED' }), []), 'stopped')).toEqual(['accepted'])
    expect(inspectionSteps(ins({ status: 'COMPLETED', inspectionType: 'VERIFICATION' }), []).map((s) => s.key)).not.toContain('resolution')
  })
})
