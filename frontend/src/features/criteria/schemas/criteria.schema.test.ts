import { describe, expect, it } from 'vitest'
import {
  criterionSchema,
  escalationSchema,
  frequencySchema,
  riskLevelsSchema,
  templateSchema,
} from '@/features/criteria/schemas/criteria.schema'

describe('criteria.schema', () => {
  it('kiểm tra criterionSchema yêu cầu nhóm tiêu chí và mức ảnh hưởng 1–5', () => {
    const invalid = criterionSchema.safeParse({
      groupId: null,
      code: 'TC-01',
      name: 'Kiểm tra nhiệt độ tủ mát',
      checkMethod: '',
      evidenceRequired: '',
      baseImpact: 6,
      sortOrder: 1,
      active: true,
    })
    expect(invalid.success).toBe(false)

    const valid = criterionSchema.safeParse({
      groupId: 10,
      code: 'TC-VS.01',
      name: 'Kiểm tra nhiệt độ tủ mát',
      checkMethod: 'Đo nhiệt kế',
      evidenceRequired: 'Ảnh chụp',
      baseImpact: 3,
      sortOrder: 1,
      active: true,
    })
    expect(valid.success).toBe(true)
  })

  it('kiểm tra templateSchema hỗ trợ cả PERIODIC và SURPRISE và bắt buộc >= 1 tiêu chí', () => {
    const emptyCriteria = templateSchema.safeParse({
      code: 'TPL-DX-01',
      name: 'Mẫu kiểm tra đột xuất ATTP',
      companyId: null,
      inspectionType: 'SURPRISE',
      description: '',
      criterionIds: [],
      active: true,
    })
    expect(emptyCriteria.success).toBe(false)

    const validSurprise = templateSchema.safeParse({
      code: 'TPL-DX-01',
      name: 'Mẫu kiểm tra đột xuất ATTP',
      companyId: null,
      inspectionType: 'SURPRISE',
      description: 'Kiểm tra đột xuất vệ sinh an toàn thực phẩm',
      criterionIds: [1, 2, 3],
      active: true,
    })
    expect(validSurprise.success).toBe(true)
  })

  it('kiểm tra frequencySchema giới hạn 1–24 tháng nguyên', () => {
    expect(frequencySchema.safeParse({ periodMonths: 0, effectiveFrom: '2026-12-01', note: '' }).success).toBe(false)
    expect(frequencySchema.safeParse({ periodMonths: 25, effectiveFrom: '2026-12-01', note: '' }).success).toBe(false)
    expect(frequencySchema.safeParse({ periodMonths: 6.5, effectiveFrom: '2026-12-01', note: '' }).success).toBe(false)
    expect(frequencySchema.safeParse({ periodMonths: 6, effectiveFrom: '2026-12-01', note: 'Chu kỳ 6 tháng' }).success).toBe(true)
  })

  it('kiểm tra escalationSchema và riskLevelsSchema (tăng dần & không trùng mã)', () => {
    expect(
      escalationSchema.safeParse({
        thresholdCount: 3,
        stepIncrease: 1,
        maxImpact: 5,
        resetPeriodMonths: 6,
        effectiveFrom: '2026-12-01',
        note: '',
      }).success,
    ).toBe(true)

    const nonIncreasing = riskLevelsSchema.safeParse({
      levels: [
        { code: 'M1', name: 'Thấp', maxScore: 5, remediationDays: 30, action: '' },
        { code: 'M2', name: 'Trung bình', maxScore: 4, remediationDays: 14, action: '' },
        { code: 'M3', name: 'Cao', maxScore: null, remediationDays: 7, action: '' },
      ],
    })
    expect(nonIncreasing.success).toBe(false)

    const duplicateCode = riskLevelsSchema.safeParse({
      levels: [
        { code: 'M1', name: 'Thấp', maxScore: 3, remediationDays: 30, action: '' },
        { code: 'M1', name: 'Cao', maxScore: null, remediationDays: 7, action: '' },
      ],
    })
    expect(duplicateCode.success).toBe(false)

    const validLevels = riskLevelsSchema.safeParse({
      levels: [
        { code: 'M1', name: 'Thấp', maxScore: 3, remediationDays: 30, action: 'Nhắc nhở' },
        { code: 'M2', name: 'Trung bình', maxScore: 6, remediationDays: 14, action: 'Khắc phục' },
        { code: 'M3', name: 'Cao', maxScore: 10, remediationDays: 7, action: 'Khắc phục nhanh' },
        { code: 'M4', name: 'Nghiêm trọng', maxScore: null, remediationDays: 1, action: 'Xử lý ngay' },
      ],
    })
    expect(validLevels.success).toBe(true)
  })
})
