import { Dialog } from 'antd-mobile'
import { useState } from 'react'
import { confirmMobile, mobileToast } from '@/components/feedback/mobileFeedback'
import { useAcceptInspection, useInspectionCheckin } from '@/features/inspections/hooks/useInspectionData'
import { LOCATION_STATUS_META, type InspectionResponse } from '@/features/inspections/inspection.types'
import { useGeolocation, type GeoFix } from '@/hooks/useGeolocation'
import { getErrorMessage } from '@/lib/http'
import { ExecutionCheckinCard } from './ExecutionCheckinCard'

const CHECKIN_FIX_MAX_AGE_MS = 30_000

export function ExecutionStartPanel({ inspection, canExecute }: { inspection: InspectionResponse; canExecute: boolean }) {
  const accept = useAcceptInspection()
  const checkin = useInspectionCheckin()
  const { status: geoStatus, fix: geoFix, error: geoError, locate } = useGeolocation()
  const [previousFix, setPreviousFix] = useState<GeoFix | null>(null)
  const needsAcceptance = canExecute && !inspection.acceptedAt
  const isRemote = inspection.inspectionMode === 'REMOTE'

  const onAccept = async () => {
    try {
      await accept.mutateAsync(inspection.id)
      mobileToast.success('Đã nhận việc')
    } catch (error) {
      mobileToast.fail(getErrorMessage(error))
    }
  }

  const measureAgain = () => {
    if (geoStatus === 'ready' && geoFix) setPreviousFix(geoFix)
    locate()
  }

  const onCheckin = async () => {
    if (!canExecute || needsAcceptance || checkin.isPending) return
    const fix = !isRemote && geoStatus === 'ready' ? geoFix : null
    if (!isRemote) {
      if (geoStatus === 'locating') return
      if (geoStatus === 'idle' || (fix && (!previousFix || Date.now() - fix.timestamp > CHECKIN_FIX_MAX_AGE_MS))) {
        measureAgain()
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
      previousFix={previousFix}
      geoStatus={geoStatus}
      geoError={geoError}
      isPending={checkin.isPending}
      onCheckin={onCheckin}
      onRetryGeo={measureAgain}
    />
  )
}
