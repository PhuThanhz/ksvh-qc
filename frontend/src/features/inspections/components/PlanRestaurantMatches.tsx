import { RightOutlined } from '@ant-design/icons'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { INSPECTION_STATUS_META } from '@/features/inspections/constants/status'
import type { PlanResponse } from '@/features/inspections/inspection.types'

const MAX_SHOWN = 3

interface Props {
  plan: PlanResponse
  /** Mở phiếu của nhà hàng; bỏ trống = không có quyền xem phiếu. */
  onOpenInspection?: (inspectionId: number) => void
}

/** Khi tìm theo tên nhà hàng: nhà hàng khớp và phiếu đang ở bước nào, bấm để xem tiến trình. */
export function PlanRestaurantMatches({ plan, onOpenInspection }: Props) {
  // Máy chủ bản cũ chưa trả trường này: coi như không có, không để sập cả trang
  const matches = plan.matchedRestaurants ?? []
  if (matches.length === 0) return null
  return (
    <ul className="plan-matches" aria-label="Nhà hàng khớp tìm kiếm">
      {matches.slice(0, MAX_SHOWN).map((m) => {
        const id = m.inspectionId
        const content = (
          <>
            <span className="plan-matches__name">{m.restaurantName}</span>
            {m.inspectionStatus
              ? <StatusBadge status={m.inspectionStatus} meta={INSPECTION_STATUS_META} />
              : <span className="plan-cell-sub">Chưa có phiếu</span>}
          </>
        )
        return (
          <li key={m.assignmentId}>
            {id && onOpenInspection ? (
              <button type="button" className="plan-matches__row" onClick={(e) => { e.stopPropagation(); onOpenInspection(id) }}>
                {content}
                <RightOutlined aria-hidden="true" />
              </button>
            ) : (
              <div className="plan-matches__row">{content}</div>
            )}
          </li>
        )
      })}
      {matches.length > MAX_SHOWN && <li className="plan-cell-sub">và {matches.length - MAX_SHOWN} nhà hàng khác, mở kế hoạch để xem</li>}
    </ul>
  )
}
