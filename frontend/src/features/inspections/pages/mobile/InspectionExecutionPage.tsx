import { LeftOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { ErrorState } from '@/components/feedback/ErrorState'
import { confirmMobile, mobileToast } from '@/components/feedback/mobileFeedback'
import { useSession } from '@/features/auth'
import { useInspection, useInspectionItems, useInspectionMutations } from '@/features/inspections/hooks/useInspectionData'
import { INSPECTION_KIND_LABEL, type InspectionKind, type InspectionSubmitItemRequest } from '@/features/inspections/inspection.types'
import { useInspectionDraft } from '@/features/inspections/hooks/useInspectionDraft'
import {
  ExecutionCriteriaList,
  type CriterionFocusRequest,
} from '@/features/inspections/components/mobile/ExecutionCriteriaList'
import { ExecutionHeaderCard } from '@/features/inspections/components/mobile/ExecutionHeaderCard'
import { ExecutionPriorFindingsBanner } from '@/features/inspections/components/mobile/ExecutionPriorFindingsBanner'
import { ExecutionStartPanel } from '@/features/inspections/components/mobile/ExecutionStartPanel'
import { ExecutionStatusBanner } from '@/features/inspections/components/mobile/ExecutionStatusBanner'
import { ExecutionStickyProgress } from '@/features/inspections/components/mobile/ExecutionStickyProgress'
import { ExecutionSubmitBar } from '@/features/inspections/components/mobile/ExecutionSubmitBar'
import { InspectionReport } from '@/features/inspections/components/mobile/InspectionReport'
import { getMissingRequirement, MISSING_MESSAGE } from '@/features/inspections/components/mobile/ExecutionValidation'
import { clearQueuedMedia, OFFLINE_KEY_PREFIX } from '@/features/media'
import { PERMISSIONS, satisfies, usesStoreView } from '@/permissions'

export function InspectionExecutionPage() {
  const { id } = useParams<{ id: string }>()
  const insId = Number(id)
  return <InspectionExecution key={insId} insId={insId} />
}

function InspectionExecution({ insId }: { insId: number }) {
  const navigate = useNavigate()
  const { state } = useLocation() as { state?: { returnTo?: string } }
  const { user } = useSession()

  const queryId = Number.isSafeInteger(insId) && insId > 0 ? insId : undefined
  const { data: ins, isLoading, refetch } = useInspection(queryId)
  const { data: items, isLoading: isLoadingItems, refetch: refetchItems } = useInspectionItems(queryId)
  const { submit } = useInspectionMutations()
  const canExecute = Boolean(user && ins?.inspectorId === user.id && satisfies(user, PERMISSIONS.INSPECTION.PERFORM))
  const backTo = typeof state?.returnTo === 'string' && (state.returnTo === '/qc' || state.returnTo.startsWith('/qc?'))
    ? state.returnTo : canExecute ? '/qc?tab=tasks' : '/qc'
  const goBack = () => void navigate(backTo, { replace: true })
  const inProgress = canExecute && ins?.status === 'IN_PROGRESS'
  const draft = useInspectionDraft(insId, canExecute ? ins?.status : undefined)
  const { setOverrides, pendingCount, clearDraft, getRating } = draft
  // Tiêu chí đầu tiên còn thiếu khi bấm Gửi: tô viền đỏ + cuộn tới.
  const [focusRequest, setFocusRequest] = useState<CriterionFocusRequest | null>(null)

  const onQuickPassRemaining = async () => {
    if (!items) return
    const unrated = items.filter((it) => getRating(it).result === 'UNRATED')
    if (unrated.length === 0) return
    const confirmed = await confirmMobile({
      title: 'Chấm nhanh hàng loạt',
      content: `Đánh dấu tất cả ${unrated.length} tiêu chí chưa chấm thành "ĐẠT"? Bạn vẫn có thể chỉnh sửa lại sau.`,
      confirmText: 'Đồng ý',
    })
    if (!confirmed) return
    setOverrides((prev) => {
      const next = { ...prev }
      for (const it of unrated) next[it.criterionId] = { ...next[it.criterionId], result: 'PASS' }
      return next
    })
    mobileToast.success(`Đã đánh dấu ${unrated.length} mục là Đạt`)
  }

  const onQuickPassGroup = async (groupName: string, criterionIds: number[]) => {
    if (criterionIds.length === 0) return
    const confirmed = await confirmMobile({
      title: `Chấm nhanh nhóm "${groupName}"`,
      content: `Đánh dấu ${criterionIds.length} tiêu chí chưa chấm trong nhóm này là "ĐẠT"? Các câu đã chấm Lỗi/N/A vẫn giữ nguyên.`,
      confirmText: 'Đạt tất cả',
    })
    if (!confirmed) return
    setOverrides((prev) => {
      const next = { ...prev }
      for (const cid of criterionIds) next[cid] = { ...next[cid], result: 'PASS' }
      return next
    })
    mobileToast.success(`Đã chấm Đạt ${criterionIds.length} câu trong "${groupName}"`)
  }

  const onSubmitAll = async () => {
    if (!items) return
    if (pendingCount > 0) {
      mobileToast.info(`Còn ${pendingCount} tệp chờ tải lên. Kiểm tra mạng rồi bấm "Thử lại".`)
      return
    }
    const submitItems: InspectionSubmitItemRequest[] = []
    for (const it of items) {
      const r = getRating(it)
      const missing = getMissingRequirement(r)
      if (missing) {
        setFocusRequest({ criterionId: it.criterionId, groupName: it.groupName || 'Khác', nonce: Date.now() })
        // Thẻ thiếu đã được tô viền và cuộn tới; chỉ báo ngắn để không che nội dung.
        mobileToast.info(`Câu ${items.indexOf(it) + 1}: ${MISSING_MESSAGE[missing].toLowerCase().replace('n/a', 'N/A')}`)
        return
      }
      if (r.result === 'UNRATED') return // đã chặn ở trên, chỉ để thu hẹp kiểu
      // Ảnh chỉ thuộc về tiêu chí Không đạt; tiêu chí đổi sang Đạt/N/A không gửi kèm ảnh cũ.
      const evidenceUrls = r.result === 'FAIL' ? r.evidenceUrls?.trim() || undefined : undefined
      if (evidenceUrls?.includes(OFFLINE_KEY_PREFIX)) {
        setFocusRequest({ criterionId: it.criterionId, groupName: it.groupName || 'Khác', nonce: Date.now() })
        mobileToast.fail(`Ảnh chưa tải lên được, vui lòng xoá và chụp lại: ${it.criterionName}`)
        return
      }
      submitItems.push({
        criterionId: it.criterionId,
        result: r.result,
        comment: r.comment?.trim() || undefined,
        evidenceUrls,
      })
    }
    setFocusRequest(null)

    const count = (result: string) => submitItems.filter((it) => it.result === result).length
    const confirmed = await confirmMobile({
      title: 'Gửi kết quả kiểm tra?',
      content: `${count('PASS')} Đạt · ${count('FAIL')} Không đạt · ${count('NA')} N/A. Gửi xong không sửa lại được.`,
      confirmText: 'Gửi',
      cancelText: 'Xem lại',
    })
    if (!confirmed) return

    try {
      await submit.mutateAsync({ id: insId, body: { items: submitItems } })
      clearDraft()
      void clearQueuedMedia(insId).catch(() => undefined)
      mobileToast.success('Đã gửi kết quả kiểm tra')
      navigate(backTo, { replace: true })
    } catch (err: unknown) {
      mobileToast.fail((err as { message?: string })?.message ?? 'Lỗi khi nộp biên bản')
    }
  }

  if (isLoading) {
    return <div style={{ padding: 24, textAlign: 'center', color: 'var(--app-text-secondary)' }}>Đang tải phiếu chấm...</div>
  }

  if (!ins) {
    return (
      <div className="ios-exec">
        <ExecutionTitle label="Phiếu kiểm tra" onBack={goBack} />
        <ErrorState
          kind={queryId ? 'error' : 404}
          title={queryId ? 'Không tải được phiếu kiểm tra' : undefined}
          onRetry={queryId ? () => void refetch() : undefined}
        />
      </div>
    )
  }

  // Phiếu đã chấm xong hoặc của người khác: trang đọc biên bản, không dùng khung chấm điểm.
  if (!inProgress && ins.status !== 'ASSIGNED') {
    return <InspectionReport inspection={ins} items={items} loading={isLoadingItems} storeView={usesStoreView(user)}
      onBack={goBack} onRetry={() => void refetchItems()} />
  }

  const ratings = (items ?? []).map((it) => getRating(it).result)
  const totalCriteria = ratings.length
  const ratedCount = ratings.filter((r) => r !== 'UNRATED').length

  return (
    <div className="ios-exec">
      <div className="ios-exec__chrome">
        <div className="ios-exec__chrome-inner">
          <ExecutionTitle
            label={(inProgress && ins.restaurantName) || ins.code}
            sub={inProgress && items ? [
              `Đã chấm ${ratedCount}/${totalCriteria}`,
              draft.lastSavedAt && `đã lưu ${dayjs(draft.lastSavedAt).format('HH:mm')}`,
            ].filter(Boolean).join(', ') : undefined}
            onBack={goBack}
          />
          {inProgress && items && (
            <ExecutionStickyProgress ratedCount={ratedCount} totalCriteria={totalCriteria} />
          )}
        </div>
      </div>

      {/* Khung nội dung giới hạn 940px, căn giữa trên iPad/PC (xem .ios-exec__body). */}
      <div className="ios-exec__body">
        <ExecutionStatusBanner
          isOnline={draft.isOnline}
          pendingCount={pendingCount}
          isSyncing={draft.isSyncing}
          syncError={draft.syncError}
          onRetry={() => void draft.syncPending()}
        />
        {!inProgress && <ExecutionHeaderCard inspection={ins} />}
        <ExecutionPriorFindingsBanner inspectionId={ins.id} />

        {ins.status === 'ASSIGNED' ? (
          <ExecutionStartPanel inspection={ins} canExecute={canExecute} />
        ) : items ? (
          <ExecutionCriteriaList
            items={items}
            intro={(ins.topicNames?.length ? ins.topicNames.join(', ') : ins.templateName)
              || INSPECTION_KIND_LABEL[ins.inspectionType as InspectionKind] || ''}
            insId={insId}
            inspectorName={ins.inspectorName}
            restaurantName={ins.restaurantName}
            gpsCoords={ins.checkinLat != null && ins.checkinLng != null
              ? `GPS check-in ${ins.checkinLat.toFixed(6)}, ${ins.checkinLng.toFixed(6)}`
              : undefined}
            highlightId={focusRequest?.criterionId}
            focusRequest={focusRequest}
            getRating={getRating}
            onSetResult={draft.setCriterionResult}
            onSetComment={draft.setCriterionComment}
            onSetEvidence={draft.setCriterionEvidence}
            onQuickPassGroup={onQuickPassGroup}
            onQuickPassRemaining={() => void onQuickPassRemaining()}
          />
        ) : isLoadingItems ? (
          <p role="status">Đang tải tiêu chí kiểm tra...</p>
        ) : (
          <ErrorState title="Không tải được tiêu chí kiểm tra" onRetry={() => void refetchItems()} />
        )}
      </div>

      {inProgress && items && (
        <ExecutionSubmitBar
          pendingCount={pendingCount}
          isPending={submit.isPending}
          ratedCount={ratedCount}
          totalCriteria={totalCriteria}
          onSubmit={onSubmitAll}
        />
      )}
    </div>
  )
}

function ExecutionTitle({ label, sub, onBack }: { label: string; sub?: string; onBack: () => void }) {
  return (
    <header className="qc-exec-navline">
      <button type="button" className="qc-exec-back" aria-label="Quay lại danh sách" onClick={onBack}>
        <LeftOutlined aria-hidden="true" />
      </button>
      <div className="qc-exec-navline__text">
        <h1>{label}</h1>
        {sub && <p role="status">{sub}</p>}
      </div>
    </header>
  )
}
