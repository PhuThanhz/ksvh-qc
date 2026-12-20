import type { CriterionRiskProfileItem } from '@/features/inspections/risk-profile.types'
import { formatDate } from '@/utils/format-date'

export type CriterionRiskStatus = 'ESCALATED' | 'NEAR' | 'CAPPED' | 'WATCH' | 'CLEAR'

/** Quy tắc nâng mức đang áp dụng cho nhà hàng; thiếu ngưỡng = chưa cấu hình. */
export interface EscalationRuleInfo {
  threshold?: number | null
  step?: number | null
  /** Mức cao nhất được nâng tới (thang ảnh hưởng 1–5). */
  maxImpact: number
}

export interface CriterionRiskState {
  status: CriterionRiskStatus
  /** Câu ngắn nói chuyện gì xảy ra tiếp theo. */
  hint: string
}

/** Diễn giải số liệu server đã tính thành tình trạng dễ đọc; không tự tính lại mức hay tần suất. */
export function criterionRiskState(c: CriterionRiskProfileItem, rule: EscalationRuleInfo): CriterionRiskState {
  if (c.isEscalated) {
    return { status: 'ESCALATED', hint: `Về mức ${c.baseImpact} từ ${formatDate(c.expectedResetDate)}` }
  }
  if (c.frequencyInPeriod === 0) return { status: 'CLEAR', hint: 'Không lỗi trong kỳ này' }
  if (!rule.threshold) return { status: 'WATCH', hint: 'Chưa có quy tắc nâng mức' }
  if (c.baseImpact >= rule.maxImpact) return { status: 'CAPPED', hint: 'Không nâng thêm được nữa' }

  const remaining = Math.max(1, rule.threshold - c.frequencyInPeriod)
  const next = Math.min(c.baseImpact + (rule.step ?? 1), rule.maxImpact)
  return { status: remaining === 1 ? 'NEAR' : 'WATCH', hint: `Thêm ${remaining} lần lỗi sẽ lên mức ${next}` }
}
