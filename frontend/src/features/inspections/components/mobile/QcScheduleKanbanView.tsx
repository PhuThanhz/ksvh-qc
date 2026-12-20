import { formatDecimal } from '@/utils/format-number'
import { Button } from 'antd-mobile'
import dayjs from 'dayjs'
import { getScheduleItemTone, getScheduleKindMeta } from './schedule.utils'
import type { MyScheduleItem } from '@/features/inspections/inspection.types'

interface Props {
  items: MyScheduleItem[]
  canPerform: boolean
  onOpenInspection: (inspectionId: number) => void
}

const COLUMNS = [
  { key: 'pending', title: 'Được giao / Dự kiến', barClass: 'qc-cal-bar--pending' },
  { key: 'active', title: 'Đang chấm / Chờ duyệt', barClass: 'qc-cal-bar--active' },
  { key: 'done', title: 'Đã hoàn thành', barClass: 'qc-cal-bar--done' },
] as const

/** Bảng Kanban theo trạng thái cho Lịch công tác (3 cột chuẩn Apple). */
export function QcScheduleKanbanView({ items, canPerform, onOpenInspection }: Props) {
  return (
    <div className="qc-kanban">
      {COLUMNS.map((col) => {
        const colItems = items.filter((it) => getScheduleItemTone(it) === col.key)
        return (
          <div key={col.key} className="qc-kanban__col">
            <div className="qc-kanban__col-head">
              <span className="qc-kanban__col-title">
                <span className={`qc-cal-legend__bar ${col.barClass}`} />
                {col.title}
              </span>
              <span className="qc-kanban__col-count">{colItems.length}</span>
            </div>

            <div className="qc-kanban__cards">
              {colItems.length === 0 ? (
                <div className="qc-kanban__empty">Không có lịch</div>
              ) : (
                colItems.map((it, idx) => {
                  const kind = getScheduleKindMeta(it.inspectionType)
                  const isActionable =
                    (it.inspectionStatus === 'ASSIGNED' || it.inspectionStatus === 'IN_PROGRESS') && canPerform

                  return (
                    <div key={`${it.assignmentId ?? 'a'}-${it.inspectionId ?? idx}`} className="qc-kanban__card">
                      <div className="qc-kanban__card-top">
                        <span className="qc-kanban__date">{dayjs(it.date).format('ddd · DD/MM')}</span>
                        <span className={`qc-kind-tag qc-kind-tag--${kind.tone}`}>{kind.label}</span>
                      </div>

                      <div className="qc-kanban__name">
                        {it.restaurantName ?? `Nhà hàng #${it.restaurantId}`}
                      </div>

                      <div className="qc-kanban__sub">
                        {it.topicNames.length > 0
                          ? it.topicNames.join(', ')
                          : it.templateName || it.planTitle || 'Kiểm tra tiêu chuẩn'}
                      </div>

                      {(it.complianceScore != null || it.inspectionId) && (
                        <div className="qc-kanban__foot">
                          {it.complianceScore != null ? (
                            <span
                              className="qc-kanban__score"
                              style={{ color: Number(it.complianceScore) >= 85 ? '#248a3d' : '#c93400' }}
                            >
                              {formatDecimal(Number(it.complianceScore))}%
                            </span>
                          ) : (
                            <span />
                          )}
                          {it.inspectionId && (
                            <Button
                              className={`qc-btn qc-btn--small ${isActionable ? 'qc-btn--filled' : 'qc-btn--gray'}`}
                              onClick={() => onOpenInspection(it.inspectionId!)}
                            >
                              {isActionable && it.inspectionStatus === 'IN_PROGRESS' ? 'Chấm tiếp' : 'Mở phiếu'}
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
