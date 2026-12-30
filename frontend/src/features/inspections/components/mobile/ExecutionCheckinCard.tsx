import { CheckCircleFilled, ExclamationCircleFilled, LoadingOutlined, LockOutlined } from '@ant-design/icons'
import { GPS_MAX_ACCURACY_M } from '@/constants/app.constants'
import type { GeoFix, GeoStatus } from '@/hooks/useGeolocation'
import { CheckinTileMap } from './CheckinTileMap'
import { GeoHelp } from './GeoHelp'
import { formatDistance, haversineMeters } from './geo.utils'

interface Props {
  isRemote: boolean
  canExecute: boolean
  inspectorName?: string
  restaurantName?: string
  restaurantLat?: number | null
  restaurantLng?: number | null
  checkinRadiusM?: number | null
  geoFix: GeoFix | null
  geoStatus: GeoStatus
  geoError?: string | null
  isPending: boolean
  onCheckin: () => void
  onLocate: () => void
}

/** Check-in khi tới nơi: bản đồ, một dòng kết quả và một nút chính theo đúng bước đang ở. */
export function ExecutionCheckinCard({
  isRemote, canExecute, inspectorName, restaurantName, restaurantLat, restaurantLng, checkinRadiusM,
  geoFix, geoStatus, geoError, isPending, onCheckin, onLocate,
}: Props) {
  const locating = geoStatus === 'locating'
  const canVerify = canExecute && !isRemote
  const ready = canVerify && geoStatus === 'ready' && geoFix != null
  const failed = canVerify && geoStatus !== 'idle' && !locating && !ready
  const accuracy = geoFix ? Math.round(geoFix.accuracy) : null
  const hasTarget = restaurantLat != null && restaurantLng != null
  const hasRadius = checkinRadiusM != null && checkinRadiusM > 0
  const distanceM = ready && hasTarget ? haversineMeters(geoFix.lat, geoFix.lng, restaurantLat, restaurantLng) : null
  const inRadius = distanceM != null && hasRadius && distanceM <= checkinRadiusM
  const nearEdge = distanceM != null && hasRadius && accuracy != null && Math.abs(distanceM - checkinRadiusM) <= accuracy

  const result = !canVerify ? null
    : locating ? {
        tone: 'wait', icon: <LoadingOutlined />, title: 'Đang dò vị trí của bạn…',
        note: accuracy == null ? 'Thường mất vài giây.' : `Sai số đang là ${accuracy} m, chờ chính xác hơn.`,
      }
    : ready ? {
        tone: inRadius ? 'ok' : 'warn',
        icon: inRadius ? <CheckCircleFilled /> : <ExclamationCircleFilled />,
        title: distanceM == null || !hasRadius ? 'Đã lấy được vị trí' : inRadius ? 'Bạn đang ở nhà hàng' : 'Ngoài bán kính nhà hàng',
        note: [
          distanceM != null && `Cách ${formatDistance(distanceM)}`,
          hasRadius && `cho phép ${checkinRadiusM} m`,
          `sai số ${accuracy} m`,
        ].filter(Boolean).join(' · '),
      }
    : failed ? {
        tone: 'warn', icon: <ExclamationCircleFilled />, title: 'Chưa xác minh được vị trí',
        note: geoError ?? `Sai số ${accuracy} m, cần dưới ${GPS_MAX_ACCURACY_M} m. Hãy ra chỗ thoáng rồi thử lại.`,
      }
    : null

  const locateFirst = canVerify && !ready
  return (
    <section className="ios-checkin" aria-label={canExecute ? 'Check-in' : 'Vị trí nhà hàng'}>
      {!isRemote && (hasTarget || geoFix != null) && (
        <CheckinTileMap
          userLat={canVerify ? geoFix?.lat : undefined}
          userLng={canVerify ? geoFix?.lng : undefined}
          accuracy={canVerify ? accuracy : undefined}
          targetLat={restaurantLat}
          targetLng={restaurantLng}
          targetName={restaurantName}
          checkinRadiusM={checkinRadiusM}
          onRefreshGeo={canVerify && !locating && !isPending ? onLocate : undefined}
        />
      )}

      <div className="ios-checkin__body">
        {result ? (
          <div className={`ios-checkin__result ios-checkin__result--${result.tone}`} role="status">
            <span className="ios-checkin__icon" aria-hidden="true">{result.icon}</span>
            <div>
              <h3>{result.title}</h3>
              <p>{result.note}</p>
            </div>
            {ready && <button type="button" className="ios-checkin__again" onClick={onLocate} disabled={isPending}>Đo lại</button>}
          </div>
        ) : (
          <div className="ios-checkin__intro">
            <h3>{isRemote ? 'Kiểm tra từ xa' : canExecute ? 'Bạn đã tới nhà hàng?' : 'Vị trí nhà hàng'}</h3>
            {canExecute && <p>{isRemote ? 'Phiếu này không cần xác minh vị trí.' : 'Lấy vị trí để xác minh, sau đó bắt đầu chấm.'}</p>}
          </div>
        )}

        {ready && !inRadius && hasRadius && <p className="ios-checkin__note">Vẫn bắt đầu được, biên bản sẽ ghi bạn ở ngoài bán kính.</p>}
        {ready && inRadius && nearEdge && <p className="ios-checkin__note">Bạn đang sát mép bán kính. Đứng gần cửa hơn rồi đo lại cho chắc.</p>}
        {!isRemote && (!hasTarget || !hasRadius) && <p className="ios-checkin__note">Nhà hàng chưa có toạ độ hoặc bán kính nên chưa đối chiếu được.</p>}
        {(geoStatus === 'denied' || geoStatus === 'unavailable') && canVerify && <GeoHelp />}

        {canExecute ? (
          <>
            <button type="button" className="ios-checkin__button" disabled={isPending || locating} onClick={locateFirst ? onLocate : onCheckin}>
              {isPending ? 'Đang bắt đầu…' : locating ? 'Đang dò vị trí…' : failed ? 'Thử lại' : locateFirst ? 'Lấy vị trí của tôi' : 'Bắt đầu kiểm tra'}
            </button>
            {failed && (
              <button type="button" className="ios-checkin__skip" disabled={isPending} onClick={onCheckin}>Bắt đầu khi chưa xác minh</button>
            )}
          </>
        ) : (
          <p className="ios-checkin__note"><LockOutlined aria-hidden="true" /> Phiếu được giao cho {inspectorName || 'chuyên viên khác'}, bạn chỉ xem được.</p>
        )}
      </div>
    </section>
  )
}
