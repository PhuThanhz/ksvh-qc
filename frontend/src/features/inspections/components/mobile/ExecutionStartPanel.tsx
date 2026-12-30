import { Dialog } from 'antd-mobile'
import { useEffect } from 'react'
import { confirmMobile, mobileToast } from '@/components/feedback/mobileFeedback'
import { useAcceptInspection, useInspectionCheckin } from '@/features/inspections/hooks/useInspectionData'
import { LOCATION_STATUS_META, type InspectionResponse } from '@/features/inspections/inspection.types'
import { useGeolocation } from '@/hooks/useGeolocation'
import { getErrorMessage } from '@/lib/http'
import { ExecutionCheckinCard } from './ExecutionCheckinCard'

/** Vị trí cũ hơn mức này thì đo lại, tránh đo một nơi rồi bắt đầu ở nơi khác. */
const CHECKIN_FIX_MAX_AGE_MS = 120_000

export function ExecutionStartPanel({ inspection, canExecute }: { inspection: InspectionResponse; canExecute: boolean }) {
  const accept = useAcceptInspection()
  const checkin = useInspectionCheckin()
  const { status: geoStatus, fix: geoFix, error: geoError, locate } = useGeolocation()
  const needsAcceptance = canExecute && !inspection.acceptedAt
  const isRemote = inspection.inspectionMode === 'REMOTE'

  // Đã từng cho phép vị trí: mở phiếu là đo luôn. Chưa cho phép thì chờ bấm nút, không tự bật hộp hỏi quyền.
  const autoLocate = canExecute && !needsAcceptance && !isRemote
  useEffect(() => {
    if (!autoLocate) return
    let active = true
    void navigator.permissions?.query({ name: 'geolocation' })
      .then((permission) => { if (active && permission.state === 'granted') locate() })
      .catch(() => undefined)
    return () => { active = false }
  }, [autoLocate, locate])

  const onAccept = async () => {
    try {
      await accept.mutateAsync(inspection.id)
      mobileToast.success('Đã nhận việc')
    } catch (error) {
      mobileToast.fail(getErrorMessage(error))
    }
  }

  const onCheckin = async () => {
    if (!canExecute || needsAcceptance || checkin.isPending) return
    const fix = !isRemote && geoStatus === 'ready' ? geoFix : null
    if (!isRemote) {
      if (geoStatus === 'locating') return
      if (fix && Date.now() - fix.timestamp > CHECKIN_FIX_MAX_AGE_MS) {
        mobileToast.info('Vị trí đã cũ, đang đo lại')
        locate()
        return
      }
      if (!fix) {
        const confirmed = await confirmMobile({
          title: 'Bắt đầu khi chưa xác minh vị trí?',
          content: 'Biên bản sẽ ghi “Chưa xác minh vị trí”. Bạn có thể quay lại thử định vị GPS.',
          confirmText: 'Vẫn bắt đầu',
          cancelText: 'Quay lại',
        })
        if (!confirmed) return
      }
    }

    try {
      const { locationStatus } = await checkin.mutateAsync({
        id: inspection.id,
        body: fix ? { latitude: fix.lat, longitude: fix.lng } : {},
      })
      const status = locationStatus ? LOCATION_STATUS_META[locationStatus].label : null
      const message = status ? `Bắt đầu kiểm tra · ${status}` : 'Đã bắt đầu kiểm tra'
      if (locationStatus === 'OUTSIDE_RADIUS' || locationStatus === 'UNVERIFIED') mobileToast.info(message)
      else mobileToast.success(message)
    } catch (error) {
      void Dialog.alert({ title: 'Không bắt đầu được phiếu', content: getErrorMessage(error), confirmText: 'Đã hiểu' })
    }
  }

  if (needsAcceptance) {
    return (
      <div className="qc-checkin-card">
        <div>
          <div className="qc-checkin-card__title">Phiếu mới được phân công</div>
          <div className="qc-checkin-card__sub">
            {isRemote ? 'Nhận việc để bắt đầu kiểm tra từ xa.' : 'Nhận việc trước, sau đó check-in khi tới nhà hàng.'}
          </div>
        </div>
        <button type="button" className="qc-checkin-btn" disabled={accept.isPending} onClick={onAccept}>
          {accept.isPending ? 'Đang nhận việc…' : 'Nhận việc'}
        </button>
      </div>
    )
  }

  return (
    <ExecutionCheckinCard
      isRemote={isRemote}
      canExecute={canExecute}
      inspectorName={inspection.inspectorName}
      restaurantName={inspection.restaurantName}
      restaurantLat={inspection.restaurantLat}
      restaurantLng={inspection.restaurantLng}
      checkinRadiusM={inspection.restaurantCheckinRadiusM}
      geoFix={geoFix}
      geoStatus={geoStatus}
      geoError={geoError}
      isPending={checkin.isPending}
      onCheckin={onCheckin}
      onLocate={locate}
    />
  )
}
