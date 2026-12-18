import { Dialog, NavBar } from 'antd-mobile'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { confirmMobile, mobileToast } from '@/components/feedback/mobileFeedback'
import { useSession } from '@/features/auth'
import { useGeolocation } from '@/hooks/useGeolocation'
import { useInspection, useInspectionItems, useInspectionMutations } from '@/features/inspections/hooks/useInspectionData'
import type { InspectionSubmitItemRequest } from '@/features/inspections/inspection.types'
import { LOCATION_STATUS_META } from '@/features/inspections/inspection.types'
import { useInspectionDraft } from '@/features/inspections/hooks/useInspectionDraft'
import { ExecutionCheckinCard } from '@/features/inspections/components/mobile/ExecutionCheckinCard'
import {
  ExecutionCriteriaList,
  type CriterionFocusRequest,
} from '@/features/inspections/components/mobile/ExecutionCriteriaList'
import { ExecutionHeaderCard } from '@/features/inspections/components/mobile/ExecutionHeaderCard'
import { ExecutionPriorFindingsBanner } from '@/features/inspections/components/mobile/ExecutionPriorFindingsBanner'
import { ExecutionStatusBanner } from '@/features/inspections/components/mobile/ExecutionStatusBanner'
import { ExecutionStickyProgress } from '@/features/inspections/components/mobile/ExecutionStickyProgress'
import { ExecutionSubmitBar } from '@/features/inspections/components/mobile/ExecutionSubmitBar'
import { getMissingRequirement, MISSING_MESSAGE } from '@/features/inspections/components/mobile/ExecutionValidation'
import { clearQueuedMedia, OFFLINE_KEY_PREFIX } from '@/features/media'

export function InspectionExecutionPage() {
  const { id } = useParams<{ id: string }>()
  const insId = Number(id)
  const navigate = useNavigate()
  const { user } = useSession()

  const { data: ins, isLoading, refetch } = useInspection(insId)
  const { data: items } = useInspectionItems(insId)
  const { checkin, submit } = useInspectionMutations()
  const { status: geoStatus, fix: geoFix, locate } = useGeolocation()
  const draft = useInspectionDraft(insId, ins?.status)
  const { setOverrides, pendingCount, clearDraft, getRating } = draft
  // Tiêu chí đầu tiên còn thiếu khi bấm Gửi: tô viền đỏ + cuộn tới.
  const [focusRequest, setFocusRequest] = useState<CriterionFocusRequest | null>(null)

  const needsLocation = ins?.status === 'ASSIGNED' && ins.inspectionMode === 'ON_SITE'
  useEffect(() => {
    if (needsLocation && geoStatus === 'idle') locate()
  }, [needsLocation, geoStatus, locate])

  const onPerformCheckin = async () => {
    const onSite = ins?.inspectionMode === 'ON_SITE'
    try {
      const res = await checkin.mutateAsync({
        id: insId,
        body: onSite && geoFix ? { latitude: geoFix.lat, longitude: geoFix.lng } : {},
      })
      const status = res.locationStatus ? LOCATION_STATUS_META[res.locationStatus].label : 'Đã bắt đầu'
      if (res.locationStatus === 'OUTSIDE_RADIUS') mobileToast.info(`Bắt đầu kiểm tra · ${status}`)
      else mobileToast.success(`Bắt đầu kiểm tra · ${status}`)
      void refetch()
    } catch (err: unknown) {
      void Dialog.alert({
        title: 'Không bắt đầu được phiếu',
        content: (err as { message?: string })?.message ?? 'Đã xảy ra lỗi',
        confirmText: 'Đã hiểu',
      })
    }
  }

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
        setFocusRequest({ criterionId: it.criterionId, groupName: it.groupName || 'Khác', result: r.result, nonce: Date.now() })
        mobileToast.fail(`${MISSING_MESSAGE[missing]}: ${it.criterionName}`)
        return
      }
      if (r.result === 'UNRATED') return // đã chặn ở trên, chỉ để thu hẹp kiểu
      // Ảnh chỉ thuộc về tiêu chí Không đạt; tiêu chí đổi sang Đạt/N/A không gửi kèm ảnh cũ.
      const evidenceUrls = r.result === 'FAIL' ? r.evidenceUrls?.trim() || undefined : undefined
      if (evidenceUrls?.includes(OFFLINE_KEY_PREFIX)) {
        setFocusRequest({ criterionId: it.criterionId, groupName: it.groupName || 'Khác', result: r.result, nonce: Date.now() })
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

    try {
      await submit.mutateAsync({ id: insId, body: { items: submitItems } })
      clearDraft()
      void clearQueuedMedia(insId).catch(() => undefined)
      mobileToast.success('Nộp biên bản kiểm tra thành công!')
      navigate('/qc')
    } catch (err: unknown) {
      mobileToast.fail((err as { message?: string })?.message ?? 'Lỗi khi nộp biên bản')
    }
  }

  if (isLoading || !ins) {
    return <div style={{ padding: 24, textAlign: 'center', color: 'var(--app-text-secondary)' }}>Đang tải phiếu chấm...</div>
  }

  const ratings = (items ?? []).map((it) => getRating(it).result)
  const totalCriteria = ratings.length
  const ratedCount = ratings.filter((r) => r !== 'UNRATED').length
  const canExecute = Boolean(user && ins.inspectorId === user.id)
  const inProgress = ins.status === 'IN_PROGRESS' && canExecute

  return (
    <div className="ios-exec">
      <div className="ios-exec__chrome">
        <div className="ios-exec__chrome-inner">
          <NavBar onBack={() => navigate('/qc')}>{ins.code}</NavBar>
          {inProgress && (
            <ExecutionStickyProgress
              ratedCount={ratedCount}
              totalCriteria={totalCriteria}
              passCount={ratings.filter((r) => r === 'PASS').length}
              failCount={ratings.filter((r) => r === 'FAIL').length}
              naCount={ratings.filter((r) => r === 'NA').length}
              lastSavedAt={draft.lastSavedAt}
            />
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
          status={ins.status}
          cancelReason={ins.cancelReason}
        />
        <ExecutionHeaderCard
          inspection={ins}
          remainingCount={totalCriteria - ratedCount}
          onQuickPassRemaining={onQuickPassRemaining}
        />
        <ExecutionPriorFindingsBanner restaurantId={ins.restaurantId} currentInspectionId={ins.id} />

        {ins.status === 'ASSIGNED' ? (
          <ExecutionCheckinCard
            isRemote={ins.inspectionMode === 'REMOTE'}
            canExecute={canExecute}
            inspectorName={ins.inspectorName}
            restaurantName={ins.restaurantName}
            restaurantLat={ins.restaurantLat}
            restaurantLng={ins.restaurantLng}
            checkinRadiusM={ins.restaurantCheckinRadiusM}
            geoFix={geoFix}
            geoStatus={geoStatus}
            isPending={checkin.isPending}
            onCheckin={onPerformCheckin}
            onRetryGeo={locate}
          />
        ) : (
          <ExecutionCriteriaList
            items={items}
            insId={insId}
            inspectorName={ins.inspectorName}
            restaurantName={ins.restaurantName}
            gpsCoords={geoFix ? `GPS ${geoFix.lat.toFixed(6)}, ${geoFix.lng.toFixed(6)}` : undefined}
            readOnly={!inProgress}
            highlightId={focusRequest?.criterionId}
            focusRequest={focusRequest}
            getRating={getRating}
            onSetResult={draft.setCriterionResult}
            onSetComment={draft.setCriterionComment}
            onSetEvidence={draft.setCriterionEvidence}
            onQuickPassGroup={onQuickPassGroup}
          />
        )}
      </div>

      {inProgress && (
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
