import { RightOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { lazy, Suspense, useState } from 'react'
import { Link } from 'react-router'
import { AckInspectionList } from './AckInspectionList'
import { STORE_FINDING_GROUPS } from './findingGroups'
import { MobileFindingCard } from './MobileFindingCard'
import { QcOverviewHero } from './QcOverviewHero'
import { StoreComplianceCard } from './StoreComplianceCard'
import type { FindingActionType } from '@/features/inspections/components/FindingActionModal'
import type { StoreWork } from '@/features/inspections/hooks/useStoreWork'
import type { FindingResponse, InspectionResponse, MyScheduleItem } from '@/features/inspections/inspection.types'
import { cleanDisplayName } from '@/utils/greeting'

const FindingDetailModal = lazy(() => import('../FindingDetailModal').then((m) => ({ default: m.FindingDetailModal })))
const MAX_CARDS = 4
const STAGES = STORE_FINDING_GROUPS.filter(({ key }) => key !== 'done')

interface Props {
  fullName?: string
  roleTitle: string
  work: StoreWork
  inspections: InspectionResponse[]
  schedule: MyScheduleItem[]
  canRemediate: boolean
  onAction: (finding: FindingResponse, action: FindingActionType) => void
}

/** Trang chủ Cửa hàng trưởng: việc cần làm trước, rồi điểm tuân thủ gần nhất và lịch định kỳ sắp tới. */
export function QcStoreHome({ fullName, roleTitle, work, inspections, schedule, canRemediate, onAction }: Props) {
  const [detailsId, setDetailsId] = useState<number>()
  const { totals, awaitingTotal, activeFindings, isLoading, isError } = work
  const todo = activeFindings.filter(({ status }) => status === 'OPEN' || status === 'CONFIRMED' || status === 'REMEDIATING')
  const todoCount = totals.respond + totals.remediate + awaitingTotal
  const known = !isLoading && !isError
  const names = new Set([...activeFindings, ...inspections, ...schedule].flatMap((item) => item.restaurantName ? [item.restaurantName] : []))
  const today = dayjs().format('YYYY-MM-DD')
  const upcoming = schedule.filter((item) => item.inspectionType === 'PERIODIC' && item.date >= today
    && (!item.inspectionStatus || item.inspectionStatus === 'ASSIGNED')).slice(0, 4)

  return (
    <div className="qc-today">
      <QcOverviewHero fullName={cleanDisplayName(fullName)} roleTitle={roleTitle} place={names.size === 1 ? [...names][0] : undefined}
        message={known ? todoCount > 0 ? `Bạn có ${todoCount} việc cần xử lý.` : 'Hiện không có việc cần xử lý. Cảm ơn bạn!' : undefined} />

      <nav className="qc-widget qc-today__stages" aria-label="Lỗi của nhà hàng">
        {STAGES.map(({ key, label }) => (
          <Link key={key} className="qc-today-stage" to={`/qc?tab=findings&group=${key}`}>
            <span>{label}</span>
            <strong>{known ? totals[key] : '—'}</strong>
          </Link>
        ))}
      </nav>

      <div className="qc-overview-split">
        <section className="qc-today__queue" aria-labelledby="qc-store-todo">
          <div className="qc-section-header">
            <h2 id="qc-store-todo" className="qc-section-header__title">Việc cần làm</h2>
            <Link className="qc-see-all" to="/qc?tab=findings">Tất cả lỗi <RightOutlined aria-hidden="true" style={{ fontSize: 10 }} /></Link>
          </div>
          <AckInspectionList />
          {todo.length > 0 && <div className="qc-store-cards">{todo.slice(0, MAX_CARDS).map((finding) => (
            <MobileFindingCard key={finding.id} finding={finding} canRespond canRemediate={canRemediate}
              onAction={onAction} onOpenDetails={setDetailsId} />
          ))}</div>}
          {(isError || (todo.length === 0 && awaitingTotal === 0)) && (
            <div className="qc-list-state" role="status">
              <strong>{isLoading ? 'Đang tải công việc…' : isError ? 'Không tải được công việc' : 'Mọi việc đã xong'}</strong>
              {isError && <button type="button" className="qc-plain-action" onClick={() => void work.refetch()}>Thử lại</button>}
            </div>
          )}
        </section>

        <div className="qc-today__queue">
          <StoreComplianceCard inspections={inspections} />
          <section className="qc-widget" aria-labelledby="qc-store-schedule">
            <div className="qc-store-head">
              <h2 id="qc-store-schedule">Lịch kiểm tra sắp tới</h2>
              <Link className="qc-text-btn" to="/qc?tab=schedule">Xem lịch</Link>
            </div>
            {upcoming.length > 0 ? (
              <div className="qc-list">{upcoming.map((item, index) => {
                const day = dayjs(item.date)
                return (
                  <div key={item.assignmentId ?? item.inspectionId ?? index} className="qc-list__row">
                    <div className="qc-list__date">
                      <div className="qc-list__dow">Th {day.format('M')}</div>
                      <div className="qc-list__day">{day.format('D')}</div>
                    </div>
                    <span className="qc-list__body">
                      <span className="qc-agenda__name">{item.restaurantName ?? `Nhà hàng #${item.restaurantId}`}</span>
                      <span className="qc-agenda__template">{item.templateName || item.planTitle || 'Kiểm tra định kỳ'}</span>
                    </span>
                  </div>
                )
              })}</div>
            ) : <p className="qc-store-empty">Chưa có lịch định kỳ sắp tới.</p>}
          </section>
        </div>
      </div>

      {detailsId != null && <Suspense fallback={null}>
        <FindingDetailModal open findingId={detailsId} onClose={() => setDetailsId(undefined)} />
      </Suspense>}
    </div>
  )
}
