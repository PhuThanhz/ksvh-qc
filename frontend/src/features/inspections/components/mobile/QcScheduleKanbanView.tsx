import { RightOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { RestaurantLogo } from './RestaurantLogo'
import { getScheduleItemTone, getScheduleKindMeta } from './schedule.utils'
import type { MyScheduleItem } from '@/features/inspections/inspection.types'
import { formatDecimal } from '@/utils/format-number'

interface Props {
  items: MyScheduleItem[]
  canPerform: boolean
  onOpenInspection: (inspectionId: number) => void
}

const COLUMNS = [
  { key: 'pending', title: 'Chưa chấm' },
  { key: 'active', title: 'Đang xử lý' },
  { key: 'done', title: 'Đã chấm' },
] as const

const scoreTone = (score: number) => (score >= 85 ? 'green' : score >= 70 ? 'orange' : 'red')

/** Dòng cuối thẻ: điểm, tình trạng duyệt kế hoạch hoặc việc làm được. */
function CardFoot({ item, canPerform }: { item: MyScheduleItem; canPerform: boolean }) {
  const inProgress = item.inspectionStatus === 'IN_PROGRESS'
  const score = item.complianceScore == null ? null : Number(item.complianceScore)
  const waitingApproval = !inProgress && item.planStatus === 'PENDING_APPROVAL'
  if (score == null && !waitingApproval && !item.inspectionId) return null
  return (
    <span className="qc-kanban__foot">
      {score != null && <span className={`qc-card__score qc-tone--${scoreTone(score)}`}>{formatDecimal(score)}%</span>}
      {waitingApproval && <span className="qc-status qc-tone--orange">Chờ duyệt kế hoạch</span>}
      {item.inspectionId && (
        <span className="qc-kanban__open">
          {inProgress && canPerform ? 'Chấm tiếp' : 'Xem phiếu'} <RightOutlined aria-hidden="true" />
        </span>
      )}
    </span>
  )
}

function KanbanCard({ item, canPerform, onOpenInspection }: { item: MyScheduleItem } & Omit<Props, 'items'>) {
  const { inspectionId } = item
  const template = item.topicNames.length > 0 ? item.topicNames.join(', ') : item.templateName || item.planTitle || 'Kiểm tra tiêu chuẩn'
  const content = (
    <>
      <span className="qc-kanban__place">
        <RestaurantLogo name={item.restaurantName ?? undefined} />
        <span className="qc-kanban__info">
          <span className="qc-kanban__name">{item.restaurantName ?? `Nhà hàng #${item.restaurantId}`}</span>
          <span className="qc-kanban__meta">{dayjs(item.date).format('ddd, DD/MM')} · {getScheduleKindMeta(item.inspectionType).label}</span>
        </span>
      </span>
      <span className="qc-kanban__template" title={template}>{template}</span>
      <CardFoot item={item} canPerform={canPerform} />
    </>
  )
  // Lịch chưa sinh phiếu thì chưa có gì để mở: thẻ chỉ để xem.
  return inspectionId
    ? <button type="button" className="qc-kanban__card qc-kanban__card--link" onClick={() => onOpenInspection(inspectionId)}>{content}</button>
    : <div className="qc-kanban__card">{content}</div>
}

/** Kanban lịch công tác: ba cột theo tiến độ. Điện thoại và iPad dọc vuốt ngang từng cột, màn rộng hiện cả ba. */
export function QcScheduleKanbanView({ items, canPerform, onOpenInspection }: Props) {
  return (
    <div className="qc-kanban" role="group" aria-label="Kanban lịch công tác">
      {COLUMNS.map(({ key, title }) => {
        const columnItems = items.filter((item) => getScheduleItemTone(item) === key)
        return (
          <section key={key} className="qc-kanban__col" aria-label={`${title}, ${columnItems.length} lịch`}>
            <header className="qc-kanban__head">
              <h3 className="qc-kanban__title">{title}</h3>
              <span className="qc-kanban__count">{columnItems.length}</span>
            </header>
            {columnItems.length === 0 && <div className="qc-kanban__empty">Chưa có lịch</div>}
            {columnItems.map((item, index) => (
              <KanbanCard key={`${item.assignmentId ?? 'a'}-${item.inspectionId ?? index}`} item={item}
                canPerform={canPerform} onOpenInspection={onOpenInspection} />
            ))}
          </section>
        )
      })}
    </div>
  )
}
