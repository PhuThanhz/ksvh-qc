import { useQueryClient } from '@tanstack/react-query'
import { PullToRefresh } from 'antd-mobile'
import dayjs from 'dayjs'
import { lazy, Suspense, useState } from 'react'
import { useSearchParams } from 'react-router'
import type { QcTabKey } from '@/app/router/MobileShell'
import { useSession } from '@/features/auth'
import type { FindingActionType } from '@/features/inspections/components/FindingActionModal'
import { AckInspectionList } from '@/features/inspections/components/mobile/AckInspectionList'
import { InspectionTaskList } from '@/features/inspections/components/mobile/InspectionTaskList'
import { PendingReviewsCard } from '@/features/inspections/components/mobile/PendingReviewsCard'
import { QcFindingList } from '@/features/inspections/components/mobile/QcFindingList'
import { QcOverviewTab } from '@/features/inspections/components/mobile/QcOverviewTab'
import { QcScheduleTab } from '@/features/inspections/components/mobile/QcScheduleTab'
import { QcStoreHome } from '@/features/inspections/components/mobile/QcStoreHome'
import { QcTodayWork } from '@/features/inspections/components/mobile/QcTodayWork'
import { StoreReportList } from '@/features/inspections/components/mobile/StoreReportList'
import {
  inspectionKeys,
  useFindingHistory,
  useFindings,
  useInspectionHistory,
  useInspections,
  useMySchedule,
  useMySubmissionsToday,
  useMyTasks,
  usePendingReviews,
} from '@/features/inspections/hooks/useInspectionData'
import { useStoreWork } from '@/features/inspections/hooks/useStoreWork'
import type { FindingResponse } from '@/features/inspections/inspection.types'
import { PERMISSIONS, primaryRoleLabel, usePermission, usesStoreView } from '@/permissions'

const FindingActionModal = lazy(() =>
  import('@/features/inspections/components/FindingActionModal').then((m) => ({ default: m.FindingActionModal })),
)

/** Thứ tự các tab trên thanh điều hướng (khớp MobileShell). */
const TAB_ORDER: readonly QcTabKey[] = ['overview', 'tasks', 'schedule', 'findings']
const STORE_TAB_ORDER: readonly QcTabKey[] = ['overview', 'findings', 'tasks', 'schedule']

export function InspectionHomePage() {
  const queryClient = useQueryClient()
  const { user } = useSession()
  const { allows } = usePermission()

  const canPerform = allows(PERMISSIONS.INSPECTION.PERFORM)
  const storeView = usesStoreView(user)
  const canRespond = allows(PERMISSIONS.FINDING.RESPOND)
  const canRemediate = allows(PERMISSIONS.FINDING.REMEDIATE)
  const canVerify = allows(PERMISSIONS.FINDING.VERIFY)

  const [searchParams, setSearchParams] = useSearchParams()
  const rawTab = searchParams.get('tab')
  const tab: QcTabKey =
    rawTab === 'tasks' || rawTab === 'schedule' || rawTab === 'findings' || rawTab === 'overview'
      ? rawTab
      : 'overview'

  // Hướng trượt khi đổi tab: sang mục bên phải trượt từ phải vào, ngược lại từ trái.
  const [tabMotion, setTabMotion] = useState({ tab, className: '' })
  if (tabMotion.tab !== tab) {
    const order = storeView ? STORE_TAB_ORDER : TAB_ORDER
    const back = order.indexOf(tab) < order.indexOf(tabMotion.tab)
    setTabMotion({ tab, className: back ? 'qc-tab-enter qc-tab-enter--back' : 'qc-tab-enter' })
  }

  const setTab = (newTab: QcTabKey) => setSearchParams({ tab: newTab })

  const scheduleFrom = dayjs().subtract(45, 'day').format('YYYY-MM-DD')
  const scheduleTo = dayjs().add(75, 'day').format('YYYY-MM-DD')

  const { data: assignedTasks, isLoading: loadingTasks, isError: tasksError, refetch: refetchTasks } = useMyTasks()
  const tasks = assignedTasks ?? []
  const submissions = useMySubmissionsToday(canPerform && tab === 'overview')
  const { data: inspectionsPage, refetch: refetchAllIns } = useInspections({ page: 0, size: 80 }, !canPerform && tab === 'overview')
  const history = useInspectionHistory(canPerform ? user?.id : undefined, tab === 'tasks')
  const { data: findingsPage, refetch: refetchFindings } = useFindings({ page: 0, size: 80 })
  const findingHistory = useFindingHistory(tab === 'findings')
  const { data: pendingReviews = [], refetch: refetchReviews } = usePendingReviews(allows(PERMISSIONS.FINDING.REVIEW_APPEAL))
  const { data: schedule = [], refetch: refetchSchedule } = useMySchedule({ from: scheduleFrom, to: scheduleTo })

  const storeWork = useStoreWork(storeView)

  const [actionState, setActionState] = useState<{ open: boolean; action?: FindingActionType; finding?: FindingResponse }>({
    open: false,
  })

  const roleTitle = primaryRoleLabel(user?.roles)

  const onOpenAction = (f: FindingResponse, a: FindingActionType) => {
    setActionState({ open: true, action: a, finding: f })
  }

  const allInspections = inspectionsPage?.items ?? []
  const historyInspections = history.data?.pages.flatMap((page) => page.items) ?? []
  const historyFindings = findingHistory.data?.pages.flatMap((page) => page.items) ?? []
  const allFindings = findingsPage?.items ?? []

  return (
    <PullToRefresh
      onRefresh={async () => {
        if (storeView) await queryClient.invalidateQueries({ queryKey: inspectionKeys.all })
        else if (tab === 'tasks') await Promise.all([refetchTasks(), history.refetch()])
        else if (tab === 'findings') await Promise.all([findingHistory.refetch(), refetchReviews()])
        else if (tab === 'schedule') await queryClient.invalidateQueries({ queryKey: [...inspectionKeys.plans(), 'my-schedule'] })
        else if (canPerform) await Promise.all([refetchTasks(), submissions.refetch()])
        else await Promise.all([refetchTasks(), refetchAllIns(), refetchFindings(), refetchReviews(), refetchSchedule()])
      }}
    >
      <div key={tab} className={`qc-shell__container qc-workbench ${tabMotion.className}`}>
        {tab === 'overview' && (canPerform ? (
          <QcTodayWork
            fullName={user?.fullName}
            roleTitle={roleTitle}
            tasks={assignedTasks}
            submissions={submissions.data}
            tasksError={tasksError}
            submissionsError={submissions.isError}
            onRetryTasks={() => void refetchTasks()}
            onRetrySubmissions={() => void submissions.refetch()}
          />
        ) : storeView ? (
          <QcStoreHome fullName={user?.fullName} roleTitle={roleTitle} work={storeWork} inspections={allInspections}
            schedule={schedule} canRemediate={canRemediate} onAction={onOpenAction} />
        ) : (
          <QcOverviewTab
            fullName={user?.fullName}
            roleTitle={roleTitle}
            tasks={tasks}
            allInspections={allInspections}
            findings={allFindings}
            pendingReviews={pendingReviews}
            schedule={schedule}
            canRespond={canRespond}
            onSwitchTab={setTab}
            onOpenFindingAction={onOpenAction}
          />
        ))}

        {tab === 'tasks' && (
          <section className="qc-page-section">
            <header className="qc-page-heading">
              <h1>{storeView ? 'Biên bản' : canPerform ? 'Việc của tôi' : 'Phiếu kiểm tra'}</h1>
              {storeView && <p>Kết quả các lần kiểm tra tại nhà hàng.</p>}
              {canPerform && <p>Nhận phiếu và theo dõi tiến độ kiểm tra.</p>}
            </header>

            {storeView ? (
              <StoreReportList awaiting={storeWork.awaitingReports} history={historyInspections}
                loading={storeWork.isLoading || history.isLoading}
                onRetry={storeWork.isError || history.isError ? () => void Promise.all([storeWork.refetch(), history.refetch()]) : undefined}
                loadMore={history.hasNextPage ? () => void history.fetchNextPage() : undefined}
                loadingMore={history.isFetchingNextPage} />
            ) : <InspectionTaskList
              tasks={tasks}
              history={historyInspections}
              loading={loadingTasks || history.isLoading}
              canPerform={canPerform}
              onRetry={tasksError || history.isError ? () => void Promise.all([refetchTasks(), history.refetch()]) : undefined}
              loadMore={history.hasNextPage ? () => void history.fetchNextPage() : undefined}
              loadingMore={history.isFetchingNextPage}
            />}
          </section>
        )}

        {tab === 'schedule' && (
          <section className="qc-page-section">
            <header className="qc-page-heading">
              <h1>{storeView ? 'Lịch kiểm tra' : 'Lịch công tác'}</h1>
              <p>{storeView ? 'Các lần kiểm tra định kỳ tại nhà hàng.' : 'Lịch kiểm tra được phân công cho bạn.'}</p>
            </header>
            <QcScheduleTab canPerform={canPerform} storeView={storeView} />
          </section>
        )}

        {tab === 'findings' && (
          <section className="qc-page-section">
            <header className="qc-page-heading">
              <h1>{storeView ? 'Lỗi cần xử lý' : 'Vi phạm & nghiệm thu'}</h1>
              <p>{storeView ? 'Phản hồi lỗi, gửi khắc phục và theo dõi kết quả.' : 'Theo dõi lỗi và kết quả khắc phục tại nhà hàng.'}</p>
            </header>

            <PendingReviewsCard pendingReviews={pendingReviews} onOpenAction={onOpenAction} />
            {canRespond && !storeView && <AckInspectionList />}

            <QcFindingList
              findings={storeView
                ? [...storeWork.activeFindings, ...historyFindings.filter((f) => f.status === 'CLOSED' || f.status === 'DISMISSED')]
                : historyFindings}
              storeView={storeView}
              loading={findingHistory.isLoading || (storeView && storeWork.isLoading)}
              canRespond={canRespond}
              canRemediate={canRemediate}
              canVerify={canVerify}
              onAction={onOpenAction}
              onRetry={findingHistory.isError || (storeView && storeWork.isError)
                ? () => void Promise.all([findingHistory.refetch(), ...(storeView ? [storeWork.refetch()] : [])]) : undefined}
              loadMore={findingHistory.hasNextPage ? () => void findingHistory.fetchNextPage() : undefined}
              loadingMore={findingHistory.isFetchingNextPage}
            />
          </section>
        )}

        {actionState.open && actionState.action && actionState.finding && (
          <Suspense fallback={null}>
            <FindingActionModal
              open={actionState.open}
              action={actionState.action}
              finding={actionState.finding}
              onClose={() => {
                setActionState({ open: false })
                void queryClient.invalidateQueries({ queryKey: inspectionKeys.findings() })
              }}
            />
          </Suspense>
        )}
      </div>
    </PullToRefresh>
  )
}
