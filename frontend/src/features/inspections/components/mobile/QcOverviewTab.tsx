import { RightOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { useMemo } from 'react'
import { AckInspectionList } from './AckInspectionList'
import { PendingReviewsCard } from './PendingReviewsCard'
import { QcInspectionCard } from './QcInspectionCard'
import { QcOverviewHero } from './QcOverviewHero'
import { QcOverviewKpiGrid } from './QcOverviewKpiGrid'
import { QcOverviewSidePanel } from './QcOverviewSidePanel'
import type { QcTabKey } from '@/app/router/MobileShell'
import type { FindingActionType } from '@/features/inspections/components/FindingActionModal'
import type {
  FindingResponse,
  InspectionResponse,
  MyScheduleItem,
} from '@/features/inspections/inspection.types'

interface Props {
  fullName?: string
  roleTitle: string
  tasks: InspectionResponse[]
  allInspections: InspectionResponse[]
  findings: FindingResponse[]
  pendingReviews: FindingResponse[]
  schedule: MyScheduleItem[]
  canPerform: boolean
  canCreateInspection: boolean
  canRespond: boolean
  onSwitchTab: (tab: QcTabKey) => void
  onOpenCreate: () => void
  onOpenFindingAction: (f: FindingResponse, a: FindingActionType) => void
}

export function QcOverviewTab({
  fullName,
  roleTitle,
  tasks,
  allInspections,
  findings,
  pendingReviews,
  schedule,
  canPerform,
  canCreateInspection,
  canRespond,
  onSwitchTab,
  onOpenCreate,
  onOpenFindingAction,
}: Props) {
  const cleanFullName = (fullName ?? 'Chuyên viên').replace(/\s*\([^)]*\)/g, '').trim()

  const kpis = useMemo(() => {
    const inProgress = tasks.filter((t) => t.status === 'IN_PROGRESS').length
    const assigned = tasks.filter((t) => t.status === 'ASSIGNED').length

    const scored = allInspections.filter((i) => (i.adjustedComplianceScore ?? i.complianceScore) != null)
    const avgScore =
      scored.length > 0
        ? scored.reduce((acc, i) => acc + Number(i.adjustedComplianceScore ?? i.complianceScore ?? 0), 0) / scored.length
        : null

    const thisMonthKey = dayjs().format('YYYY-MM')
    const monthSchedule = schedule.filter((s) => s.date.startsWith(thisMonthKey))
    const doneMonth = monthSchedule.filter(
      (s) => s.inspectionStatus === 'COMPLETED' || s.inspectionStatus === 'SUBMITTED' || s.inspectionStatus === 'AWAITING_ACK',
    ).length

    const urgentFindings = findings.filter(
      (f) =>
        f.status === 'OPEN' ||
        f.status === 'CONFIRMED' ||
        f.status === 'REMEDIATING' ||
        f.status === 'PENDING_VERIFICATION',
    )
    const pendingVerify = findings.filter((f) => f.status === 'PENDING_VERIFICATION').length

    return {
      activeTotal: tasks.length,
      inProgress,
      assigned,
      avgScore,
      scoredCount: scored.length,
      monthTotal: monthSchedule.length,
      doneMonth,
      urgentCount: urgentFindings.length + pendingReviews.length,
      pendingVerify,
      pendingReviewCount: pendingReviews.length,
    }
  }, [tasks, allInspections, schedule, findings, pendingReviews])

  const priorityInspections = tasks.length > 0 ? tasks.slice(0, 4) : allInspections.slice(0, 4)
  const firstTask = tasks[0]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <QcOverviewHero
        fullName={cleanFullName}
        roleTitle={roleTitle}
        firstTask={firstTask}
        canPerform={canPerform}
        canCreateInspection={canCreateInspection}
        onOpenCreate={onOpenCreate}
      />

      <QcOverviewKpiGrid kpis={kpis} onSwitchTab={onSwitchTab} />

      <div className="qc-overview-split">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <PendingReviewsCard pendingReviews={pendingReviews} onOpenAction={onOpenFindingAction} />
          {canRespond && <AckInspectionList />}

          <div className="qc-section-header">
            <span className="qc-section-header__title">
              {tasks.length > 0 ? `Phiếu kiểm tra cần thực hiện (${tasks.length})` : 'Biên bản kiểm tra gần đây'}
            </span>
            <button type="button" className="qc-see-all" onClick={() => onSwitchTab('tasks')}>
              Tất cả ({allInspections.length}) <RightOutlined style={{ fontSize: 10 }} />
            </button>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))',
              gap: 12,
            }}
          >
            {priorityInspections.map((ins) => (
              <QcInspectionCard key={ins.id} inspection={ins} canPerform={canPerform} />
            ))}
          </div>
        </div>

        <QcOverviewSidePanel schedule={schedule} canPerform={canPerform} onSwitchTab={onSwitchTab} />
      </div>
    </div>
  )
}
