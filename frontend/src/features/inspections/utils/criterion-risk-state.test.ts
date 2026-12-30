import { describe, expect, it } from 'vitest'
import type { CriterionRiskProfileItem } from '@/features/inspections/risk-profile.types'
import { criterionRiskState } from '@/features/inspections/utils/criterion-risk-state'

const RULE = { threshold: 3, step: 1, maxImpact: 5 }
const item = (over: Partial<CriterionRiskProfileItem>): CriterionRiskProfileItem => ({
  criterionId: 1, criterionCode: 'TC-1', criterionName: 'Bàn ghế', baseImpact: 2, effectiveImpact: 2, isEscalated: false,
  frequencyInPeriod: 1, totalHistoricalViolations: 1, cleanMonthsCount: 0, openFindingsCount: 0, occurrences: [], ...over,
})

describe('criterionRiskState', () => {
  it('đang nâng mức: nêu ngày trở về mức gốc', () => {
    const s = criterionRiskState(item({ isEscalated: true, effectiveImpact: 3, frequencyInPeriod: 3, expectedResetDate: '2027-05-01' }), RULE)
    expect(s).toEqual({ status: 'ESCALATED', hint: 'Về mức 2 từ 01/05/2027' })
  })
  it('còn đúng một lần lỗi là sắp nâng mức', () => {
    expect(criterionRiskState(item({ frequencyInPeriod: 2 }), RULE)).toEqual({ status: 'NEAR', hint: 'Thêm 1 lần lỗi sẽ lên mức 3' })
  })
  it('còn nhiều lần thì chỉ theo dõi', () => {
    expect(criterionRiskState(item({}), RULE)).toEqual({ status: 'WATCH', hint: 'Thêm 2 lần lỗi sẽ lên mức 3' })
  })
  it('đã ở mức trần thì không báo sắp nâng', () => {
    expect(criterionRiskState(item({ baseImpact: 5, frequencyInPeriod: 4 }), RULE).status).toBe('CAPPED')
  })
  it('hết lỗi trong kỳ, chưa có quy tắc', () => {
    expect(criterionRiskState(item({ frequencyInPeriod: 0 }), RULE).status).toBe('CLEAR')
    expect(criterionRiskState(item({}), { maxImpact: 5 }).status).toBe('WATCH')
  })
})
