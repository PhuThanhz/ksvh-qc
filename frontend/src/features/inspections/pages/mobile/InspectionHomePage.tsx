import { PlusOutlined } from '@ant-design/icons'
import { Button, ErrorBlock, PullToRefresh, Segmented } from 'antd-mobile'
import dayjs from 'dayjs'
import { lazy, Suspense, useState } from 'react'
import { useSearchParams } from 'react-router'
import type { QcTabKey } from '@/app/router/MobileShell'
import { useSession } from '@/features/auth'
import type { FindingActionType } from '@/features/inspections/components/FindingActionModal'
import { AckInspectionList } from '@/features/inspections/components/mobile/AckInspectionList'
import { InspectionTaskList } from '@/features/inspections/components/mobile/InspectionTaskList'
import { MobileFindingCard } from '@/features/inspections/components/mobile/MobileFindingCard'
import { PendingReviewsCard } from '@/features/inspections/components/mobile/PendingReviewsCard'
import { QcOverviewTab } from '@/features/inspections/components/mobile/QcOverviewTab'
import { QcScheduleTab } from '@/features/inspections/components/mobile/QcScheduleTab'
import {
  useFindings,
  useInspections,
  useMySchedule,
  useMyTasks,
  usePendingReviews,
} from '@/features/inspections/hooks/useInspectionData'
import { SegLabel } from '@/features/inspections/components/mobile/SegLabel'
import type { FindingResponse } from '@/features/inspections/inspection.types'
import { PERMISSIONS, usePermission } from '@/permissions'

const FindingActionModal = lazy(() =>
  import('@/features/inspections/components/FindingActionModal').then((m) => ({ default: m.FindingActionModal })),
)
const InspectionFormModal = lazy(() =>
  import('@/features/inspections/components/InspectionFormModal').then((m) => ({ default: m.InspectionFormModal })),
)

export function InspectionHomePage() {
  const { user } = useSession()
  const { allows } = usePermission()

  const canPerform = allows(PERMISSIONS.INSPECTION.PERFORM)
  const canRespond = allows(PERMISSIONS.FINDING.RESPOND)
  const canRemediate = allows(PERMISSIONS.FINDING.REMEDIATE)
  const canVerify = allows(PERMISSIONS.FINDING.VERIFY)
  const canCreateInspection = allows(PERMISSIONS.PLAN.CREATE) || canPerform

  const isStore = user?.roles?.includes('STORE_MANAGER') ?? false
  const [searchParams, setSearchParams] = useSearchParams()
  const rawTab = searchParams.get('tab')
  const tab: QcTabKey =
    rawTab === 'tasks' || rawTab === 'schedule' || rawTab === 'findings' || rawTab === 'overview'
      ? rawTab
      : 'overview'

  const setTab = (newTab: QcTabKey) => {
    setSearchParams(
      (prev) => {
        prev.set('tab', newTab)
        return prev
      },
      { replace: true },
    )
  }

  const [findingFilter, setFindingFilter] = useState<'urgent' | 'pending' | 'all'>('urgent')

  const scheduleFrom = dayjs().subtract(45, 'day').format('YYYY-MM-DD')
  const scheduleTo = dayjs().add(75, 'day').format('YYYY-MM-DD')

  const { data: tasks = [], isLoading: loadingTasks, refetch: refetchTasks } = useMyTasks()
  const { data: inspectionsPage, isLoading: loadingAllIns, refetch: refetchAllIns } = useInspections({ page: 0, size: 80 })
  const { data: findingsPage, isLoading: loadingFindings, refetch: refetchFindings } = useFindings({ page: 0, size: 80 })
  const { data: pendingReviews = [], refetch: refetchReviews } = usePendingReviews()
  const { data: schedule = [], refetch: refetchSchedule } = useMySchedule({ from: scheduleFrom, to: scheduleTo })

  const [createModal, setCreateModal] = useState(false)
  const [actionState, setActionState] = useState<{ open: boolean; action?: FindingActionType; finding?: FindingResponse }>({
    open: false,
  })

  const roleTitle = isStore
    ? 'Cửa hàng trưởng'
    : user?.roles?.includes('SYSTEM_ADMIN')
      ? 'Quản trị hệ thống'
      : 'Chuyên viên KSVH'

  const onOpenAction = (f: FindingResponse, a: FindingActionType) => {
    setActionState({ open: true, action: a, finding: f })
  }

  const allInspections = inspectionsPage?.items ?? []
  const allFindings = findingsPage?.items ?? []

  return (
    <PullToRefresh
      onRefresh={async () => {
        await Promise.all([refetchTasks(), refetchAllIns(), refetchFindings(), refetchReviews(), refetchSchedule()])
      }}
    >
      <div className="qc-shell__container">
        {tab === 'overview' && (
          <QcOverviewTab
            fullName={user?.fullName}
            roleTitle={roleTitle}
            tasks={tasks}
            allInspections={allInspections}
            findings={allFindings}
            pendingReviews={pendingReviews}
            schedule={schedule}
            canPerform={canPerform}
            canCreateInspection={canCreateInspection}
            canRespond={canRespond}
            onSwitchTab={setTab}
            onOpenCreate={() => setCreateModal(true)}
            onOpenFindingAction={onOpenAction}
          />
        )}

        {tab === 'tasks' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <div style={{ fontSize: 20, fontWeight: 800, color: '#ffffff', textShadow: '0 1px 3px rgba(0,0,0,0.3)' }}>
                  Biên bản & Việc chấm điểm
                </div>
                <div style={{ fontSize: 13, color: 'rgba(255, 255, 255, 0.84)' }}>
                  Quản lý toàn bộ phiếu kiểm tra được giao, đang thực hiện và đã hoàn thành
                </div>
              </div>
              {canCreateInspection && (
                <Button
                  size="middle"
                  style={{
                    background: '#ffffff',
                    color: '#0f172a',
                    borderColor: '#ffffff',
                    fontWeight: 700,
                    borderRadius: 10,
                  }}
                  onClick={() => setCreateModal(true)}
                >
                  <PlusOutlined style={{ marginRight: 5 }} />
                  Tạo phiếu kiểm tra
                </Button>
              )}
            </div>

            <InspectionTaskList
              tasks={tasks}
              allInspections={allInspections}
              loading={loadingTasks || loadingAllIns}
              canPerform={canPerform}
            />
          </div>
        )}

        {tab === 'schedule' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#ffffff', textShadow: '0 1px 3px rgba(0,0,0,0.3)' }}>
                Lịch công tác kiểm tra
              </div>
              <div style={{ fontSize: 13, color: 'rgba(255, 255, 255, 0.84)' }}>
                Theo dõi lịch phân công theo kế hoạch tháng, tiến độ đi cơ sở và phiếu đột xuất
              </div>
            </div>
            <QcScheduleTab canPerform={canPerform} />
          </div>
        )}

        {tab === 'findings' && (() => {
          const urgentItems = allFindings.filter((f) =>
            canVerify
              ? f.status === 'PENDING_VERIFICATION' || f.status === 'OPEN' || f.status === 'CONFIRMED' || f.status === 'REMEDIATING'
              : f.status === 'OPEN' || f.status === 'CONFIRMED' || f.status === 'REMEDIATING',
          )
          const pendingItems = allFindings.filter(
            (f) => f.status === 'APPEALED' || f.status === 'APPEAL_MEETING' || f.status === 'PENDING_VERIFICATION',
          )
          const displayed = findingFilter === 'urgent' ? urgentItems : findingFilter === 'pending' ? pendingItems : allFindings

          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <div style={{ fontSize: 20, fontWeight: 800, color: '#ffffff', textShadow: '0 1px 3px rgba(0,0,0,0.3)' }}>
                  Lỗi vi phạm & Nghiệm thu khắc phục
                </div>
                <div style={{ fontSize: 13, color: 'rgba(255, 255, 255, 0.84)' }}>
                  Xử lý điểm không phù hợp, thẩm định khiếu nại và nghiệm thu khắc phục tại nhà hàng
                </div>
              </div>

              <PendingReviewsCard pendingReviews={pendingReviews} onOpenAction={onOpenAction} />
              {canRespond && <AckInspectionList />}

              <div className="qc-filter-bar">
                <Segmented
                  className="qc-touch-seg"
                  value={findingFilter}
                  onChange={(v) => setFindingFilter(v as 'urgent' | 'pending' | 'all')}
                  options={[
                    { label: <SegLabel text="Cần xử lý" count={urgentItems.length} />, value: 'urgent' },
                    { label: <SegLabel text="Chờ kết quả" count={pendingItems.length} />, value: 'pending' },
                    { label: <SegLabel text="Tất cả" count={allFindings.length} />, value: 'all' },
                  ]}
                />
              </div>

              {displayed.length > 0 ? (
                <div className="qc-card-grid">
                  {displayed.map((f) => (
                    <MobileFindingCard
                      key={f.id}
                      finding={f}
                      canRespond={canRespond}
                      canRemediate={canRemediate}
                      canVerify={canVerify}
                      onAction={onOpenAction}
                    />
                  ))}
                </div>
              ) : (
                !loadingFindings && (
                  <div className="qc-surface-card" style={{ padding: '28px 16px' }}>
                    <ErrorBlock
                      status="empty"
                      style={{ '--image-height': '72px' }}
                      title="Không có mục vi phạm nào"
                      description={
                        findingFilter === 'urgent'
                          ? 'Hiện không có lỗi nào cần xử lý hoặc nghiệm thu ngay.'
                          : 'Kéo xuống để làm mới danh sách.'
                      }
                    />
                  </div>
                )
              )}
            </div>
          )
        })()}

        {createModal && (
          <Suspense fallback={null}>
            <InspectionFormModal
              open={createModal}
              onClose={() => {
                setCreateModal(false)
                void refetchTasks()
                void refetchAllIns()
                void refetchSchedule()
              }}
            />
          </Suspense>
        )}
        {actionState.open && actionState.action && actionState.finding && (
          <Suspense fallback={null}>
            <FindingActionModal
              open={actionState.open}
              action={actionState.action}
              finding={actionState.finding}
              onClose={() => {
                setActionState({ open: false })
                void refetchFindings()
                void refetchReviews()
              }}
            />
          </Suspense>
        )}
      </div>
    </PullToRefresh>
  )
}
