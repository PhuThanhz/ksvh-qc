import type { PlanResponse } from '@/features/inspections/inspection.types'

/** Tiến độ một kế hoạch: đã duyệt → thanh "đã nộp / phải kiểm tra", số trễ hạn và số còn lỗi; chưa duyệt → số nhà hàng và cảnh báo lịch đã qua. */
export function PlanProgressCell({ plan }: { plan: PlanResponse }) {
  const { total, submitted, late, pastScheduled, resolving } = plan.progress
  if (plan.status !== 'APPROVED') {
    return (
      <div className="plan-progress">
        <span className="plan-progress__count">{plan.assignmentCount} nhà hàng</span>
        {pastScheduled > 0 && <span className="plan-progress__warn">{pastScheduled} lịch đã qua ngày</span>}
      </div>
    )
  }
  if (total === 0) return <span className="plan-progress__count">Chưa phân công</span>
  const done = plan.stage === 'COMPLETED'
  return (
    <div className="plan-progress">
      <span className="plan-progress__count">
        <b>{submitted}/{total}</b> {submitted >= total ? 'đã nộp' : 'nhà hàng'}
      </span>
      <span
        className="plan-progress__track"
        role="progressbar"
        aria-label={`Đã nộp ${submitted} trên ${total} nhà hàng`}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={submitted}
      >
        <span className={done ? 'plan-progress__bar plan-progress__bar--done' : 'plan-progress__bar'} style={{ width: `${(submitted / total) * 100}%` }} />
      </span>
      {(late > 0 || resolving > 0) && (
        <span className="plan-progress__notes">
          {late > 0 && <span className="plan-progress__late">{late} trễ hạn</span>}
          {resolving > 0 && <span className="plan-progress__warn">{resolving} còn lỗi</span>}
        </span>
      )}
    </div>
  )
}
