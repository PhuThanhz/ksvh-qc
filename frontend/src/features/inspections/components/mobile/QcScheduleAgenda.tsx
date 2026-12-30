import { formatDecimal } from '@/utils/format-number'
import { RightOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { getScheduleItemTone } from './schedule.utils'
import { INSPECTION_KIND_LABEL, type MyScheduleItem } from '@/features/inspections/inspection.types'

interface Props {
  items: MyScheduleItem[]
  /** Cửa hàng trưởng: chỉ mở được biên bản đã chấm xong. */
  storeView?: boolean
  onOpenInspection: (inspectionId: number) => void
}

function getStatusBadge(it: MyScheduleItem, storeView: boolean): { label: string; tone: string } {
  if (storeView) {
    if (it.inspectionStatus === 'AWAITING_ACK') return { label: 'Chờ bạn xác nhận', tone: 'orange' }
    if (it.inspectionStatus === 'IN_PROGRESS') return { label: 'Đang kiểm tra', tone: 'orange' }
    if (!it.inspectionStatus || it.inspectionStatus === 'ASSIGNED') {
      return it.date < dayjs().format('YYYY-MM-DD') ? { label: 'Chưa kiểm tra', tone: 'gray' } : { label: 'Sắp kiểm tra', tone: 'blue' }
    }
  }
  if (it.inspectionStatus === 'COMPLETED') return { label: 'Hoàn thành', tone: 'green' }
  if (it.inspectionStatus === 'AWAITING_ACK') return { label: 'Chờ CHT xác nhận', tone: 'orange' }
  if (it.inspectionStatus === 'SUBMITTED') return { label: 'Đang xử lý lỗi', tone: 'purple' }
  if (it.inspectionStatus === 'IN_PROGRESS') return { label: 'Đang chấm', tone: 'orange' }
  if (it.inspectionStatus === 'ASSIGNED') return { label: 'Được giao', tone: 'blue' }
  if (it.planStatus === 'PENDING_APPROVAL') return { label: 'Kế hoạch chờ duyệt', tone: 'orange' }
  return { label: 'Lịch dự kiến', tone: 'gray' }
}

/** Danh sách lịch kiểu iOS: bấm cả hàng để mở phiếu, ngày chỉ hiện ở lịch đầu tiên của ngày đó. */
export function QcScheduleAgenda({ items, storeView = false, onOpenInspection }: Props) {
  return (
    <div className="qc-list">
      {items.map((it, idx) => {
        const badge = getStatusBadge(it, storeView)
        const day = dayjs(it.date)
        const firstOfDay = items[idx - 1]?.date !== it.date
        const inspectionId = !storeView || getScheduleItemTone(it) === 'done' ? it.inspectionId : null
        const content = (
          <>
            <span className="qc-list__date">
              {firstOfDay && <>
                <span className="qc-list__dow">{day.format('ddd')}</span>
                <span className="qc-list__day">{day.format('D')}</span>
              </>}
            </span>
            <span className="qc-list__body">
              <span className="qc-agenda__name">{it.restaurantName ?? `Nhà hàng #${it.restaurantId}`}</span>
              <span className="qc-agenda__template">
                {it.topicNames.length > 0 ? it.topicNames.join(', ') : it.templateName || it.planTitle || 'Kiểm tra tiêu chuẩn'}
              </span>
              <span className="qc-agenda__facts">
                <span className={`qc-status qc-tone--${badge.tone}`}>
                  {badge.label}{it.complianceScore != null && ` · ${formatDecimal(Number(it.complianceScore))}%`}
                </span>
                <span>{INSPECTION_KIND_LABEL[it.inspectionType]}{!it.exactDate && ' · Hạn kế hoạch'}</span>
              </span>
            </span>
            {inspectionId && <RightOutlined className="qc-list__chevron" aria-hidden="true" />}
          </>
        )
        const key = `${it.assignmentId ?? 'ins'}-${inspectionId ?? idx}`
        return inspectionId ? (
          <button key={key} type="button" className="qc-list__row qc-list__row--button qc-agenda__row" title={it.planCode ?? undefined}
            onClick={() => onOpenInspection(inspectionId)}>{content}</button>
        ) : (
          <div key={key} className="qc-list__row qc-agenda__row" title={it.planCode ?? undefined}>{content}</div>
        )
      })}
    </div>
  )
}
