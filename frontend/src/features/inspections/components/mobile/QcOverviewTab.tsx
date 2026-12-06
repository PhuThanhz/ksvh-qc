import {
  PlusOutlined,
  RightOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons'
import { Button } from 'antd-mobile'
import dayjs from 'dayjs'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { AckInspectionList } from './AckInspectionList'
import { PendingReviewsCard } from './PendingReviewsCard'
import { QcInspectionCard } from './QcInspectionCard'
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
  const navigate = useNavigate()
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
  const [greeting] = useState(() => {
    const hour = new Date().getHours()
    return hour < 12 ? 'Chào buổi sáng' : hour < 18 ? 'Chào buổi chiều' : 'Chào buổi tối'
  })

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="qc-hero">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14 }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <span
                style={{
                  background: 'rgba(255, 255, 255, 0.18)',
                  border: '1px solid rgba(255, 255, 255, 0.28)',
                  padding: '2px 10px',
                  borderRadius: 999,
                  fontSize: 11.5,
                  fontWeight: 600,
                }}
              >
                {roleTitle}
              </span>
              <span style={{ fontSize: 12.5, color: 'rgba(255, 255, 255, 0.8)' }}>
                {dayjs().format('dddd, DD/MM/YYYY')}
              </span>
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.25 }}>
              {greeting}, {cleanFullName}
            </div>
            <div style={{ fontSize: 13.5, color: 'rgba(255, 255, 255, 0.85)', marginTop: 4 }}>
              Hiện có <b>{kpis.activeTotal}</b> phiếu cần kiểm tra · <b>{kpis.monthTotal}</b> lịch công tác tháng này ·{' '}
              <b>{kpis.urgentCount}</b> mục vi phạm cần theo dõi.
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {firstTask && canPerform && (
              <Button
                color="primary"
                size="middle"
                style={{
                  background: '#ffffff',
                  color: '#0f172a',
                  borderColor: '#ffffff',
                  fontWeight: 700,
                  borderRadius: 10,
                }}
                onClick={() => navigate(`/qc/execute/${firstTask.id}`)}
              >
                <ThunderboltOutlined style={{ marginRight: 5, color: '#0b4fd8' }} />
                {firstTask.status === 'IN_PROGRESS' ? 'Chấm tiếp ngay' : 'Bắt đầu chấm ngay'}
              </Button>
            )}
            {canCreateInspection && (
              <Button
                size="middle"
                style={{
                  background: 'rgba(255, 255, 255, 0.14)',
                  color: '#ffffff',
                  border: '1px solid rgba(255, 255, 255, 0.45)',
                  fontWeight: 600,
                  borderRadius: 10,
                }}
                onClick={onOpenCreate}
              >
                <PlusOutlined style={{ marginRight: 5 }} />
                Tạo phiếu kiểm tra
              </Button>
            )}
          </div>
        </div>
      </div>

      <QcOverviewKpiGrid kpis={kpis} onSwitchTab={onSwitchTab} />

      <div className="qc-overview-split">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <PendingReviewsCard pendingReviews={pendingReviews} onOpenAction={onOpenFindingAction} />
          {canRespond && <AckInspectionList />}

          <div className="qc-section-header">
            <span className="qc-section-header__title">
              {tasks.length > 0 ? `Việc chấm ưu tiên (${tasks.length})` : 'Biên bản kiểm tra gần đây'}
            </span>
            <div className="qc-section-header__line" />
            <button
              type="button"
              onClick={() => onSwitchTab('tasks')}
              style={{
                border: 'none',
                background: 'rgba(255,255,255,0.18)',
                color: '#ffffff',
                padding: '4px 10px',
                borderRadius: 999,
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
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
