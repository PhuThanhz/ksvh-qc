import { CheckOutlined, CloseOutlined } from '@ant-design/icons'
import { inspectionSteps, type StepState } from '@/features/inspections/utils/inspection-steps'
import type { InspectionItemResponse, InspectionResponse } from '@/features/inspections/inspection.types'
import { formatDateTime } from '@/utils/format-date'

const STATE_LABEL: Record<StepState, string> = { done: 'Đã xong', current: 'Đang chờ', todo: 'Chưa tới', stopped: 'Đã huỷ' }

/** Thanh các bước của phiếu: đã xong tới đâu, lúc nào, ai làm. Nằm ngang ở màn rộng, dọc ở điện thoại. */
export function InspectionProgressSteps({ ins, items }: { ins: InspectionResponse; items: readonly InspectionItemResponse[] }) {
  return (
    <ol className="progress-steps" aria-label="Tiến trình của phiếu">
      {inspectionSteps(ins, items).map((s, i) => (
        <li key={s.key} className={`progress-steps__item progress-steps__item--${s.state}`} aria-current={s.state === 'current' ? 'step' : undefined}>
          <span className="progress-steps__dot" aria-hidden="true">
            {s.state === 'done' ? <CheckOutlined /> : s.state === 'stopped' ? <CloseOutlined /> : i + 1}
          </span>
          <div className="progress-steps__text">
            <b>{s.title}</b>
            <span>{s.state === 'done' && s.at ? formatDateTime(s.at) : STATE_LABEL[s.state]}</span>
            {s.state === 'done' && s.who && <span>{s.who}</span>}
            {s.note && <span>{s.note}</span>}
          </div>
        </li>
      ))}
    </ol>
  )
}
