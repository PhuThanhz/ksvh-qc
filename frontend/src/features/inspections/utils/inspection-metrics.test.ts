import { describe, expect, it } from 'vitest'
import { getComplianceGrade, inspectionLateDays } from '@/features/inspections/utils/inspection-metrics'

describe('inspection-metrics', () => {
  it('chỉ tính trễ cho phiếu chưa nộp đã qua hạn', () => {
    const today = '2026-12-20'
    expect(inspectionLateDays({ status: 'ASSIGNED', dueDate: '2026-11-30' }, today)).toBe(20)
    expect(inspectionLateDays({ status: 'IN_PROGRESS', dueDate: today }, today)).toBe(0)
    expect(inspectionLateDays({ status: 'COMPLETED', dueDate: '2026-11-30' }, today)).toBe(0)
    expect(inspectionLateDays({ status: 'ASSIGNED', dueDate: null }, today)).toBe(0)
  })

  it('có lỗi M4 thì không đạt dù điểm cao', () => {
    expect(getComplianceGrade(98, 'M4').short).toBe('Không đạt')
    expect(getComplianceGrade(98, 'M2').short).toBe('Hạng A')
  })
})
