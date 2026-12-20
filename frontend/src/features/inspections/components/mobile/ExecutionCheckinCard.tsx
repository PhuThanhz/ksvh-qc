import {
  CheckCircleFilled,
  CompassOutlined,
  ExclamationCircleFilled,
  LockOutlined,
  ReloadOutlined,
  WifiOutlined,
} from '@ant-design/icons'
import type { GeoFix, GeoStatus } from '@/hooks/useGeolocation'
import { CheckinTileMap } from './CheckinTileMap'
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
  previousFix: GeoFix | null
  geoStatus: GeoStatus
  geoError?: string | null
  isPending: boolean
  onCheckin: () => void
  onRetryGeo?: () => void
}

/** Thẻ check-in GPS 2 điểm kiểu Apple Maps: hiển thị vị trí bạn + nhà hàng, vòng Geofence & quyền thực hiện. */
export function ExecutionCheckinCard({
  isRemote,
  canExecute,
  inspectorName,
  restaurantName,
  restaurantLat,
  restaurantLng,
  checkinRadiusM,
  geoFix,
  previousFix,
  geoStatus,
  geoError,
  isPending,
  onCheckin,
  onRetryGeo,
}: Props) {
  const locating = geoStatus === 'locating'
  const hasReliableFix = geoStatus === 'ready' && geoFix != null
  const canVerify = canExecute && !isRemote
  const failed = canVerify && geoStatus !== 'idle' && !locating && !hasReliableFix
  const accuracy = geoFix ? Math.round(geoFix.accuracy) : null
  const hasTarget = restaurantLat != null && restaurantLng != null
  const hasRadius = checkinRadiusM != null && checkinRadiusM > 0
  const showMap = !isRemote && (hasTarget || (canVerify && geoFix != null))

  const distanceM =
    canVerify && hasReliableFix && hasTarget ? haversineMeters(geoFix.lat, geoFix.lng, restaurantLat, restaurantLng) : null
  const inRadius = distanceM != null && hasRadius && distanceM <= checkinRadiusM
  const canConfirmFix = canVerify && previousFix != null && hasReliableFix
  const changeM = canConfirmFix ? haversineMeters(previousFix.lat, previousFix.lng, geoFix.lat, geoFix.lng) : null
  const differs = changeM != null && geoFix != null && previousFix != null && changeM > previousFix.accuracy + geoFix.accuracy
  const nearBoundary = distanceM != null && hasRadius && geoFix != null && Math.abs(distanceM - checkinRadiusM) <= geoFix.accuracy
  const statusText = locating ? 'Đang định vị' : hasReliableFix ? `±${accuracy} m` : failed ? 'Chưa xác minh GPS' : 'Chưa lấy vị trí'
  const actionLabel = isPending ? 'Đang bắt đầu…' : !canVerify ? 'Bắt đầu kiểm tra từ xa'
    : locating ? 'Đang định vị…' : geoStatus === 'idle' ? 'Lấy vị trí GPS' : failed ? 'Bắt đầu khi chưa xác minh'
      : canConfirmFix ? 'Xác nhận vị trí và bắt đầu' : 'Đo lại GPS để xác nhận'

  return (
    <div className="qc-checkin-card">
      <div className="qc-checkin-card__head">
        <div>
          <div className="qc-checkin-card__title">
            {isRemote ? 'Kiểm tra từ xa' : canExecute ? 'Check-in tại nhà hàng' : 'Vị trí nhà hàng'}
          </div>
          <div className="qc-checkin-card__sub">
            {isRemote
              ? 'Không yêu cầu định vị GPS tại nhà hàng'
              : canExecute ? 'Lấy GPS khi bạn đã tới điểm kiểm tra' : restaurantName}
          </div>
        </div>
        {canVerify && (
          <span role="status"
            className={[
              'qc-checkin-status',
              hasReliableFix
                ? 'qc-checkin-status--ok'
                : failed
                  ? 'qc-checkin-status--warn'
                  : 'qc-checkin-status--loading',
            ].join(' ')}
          >
            {hasReliableFix ? <CheckCircleFilled /> : failed ? <ExclamationCircleFilled /> : <CompassOutlined spin={locating} />}
            {statusText}
          </span>
        )}
      </div>

      {isRemote ? (
        <div className="qc-checkin-placeholder qc-checkin-placeholder--remote">
          <span className="qc-checkin-radar__icon">
            <WifiOutlined />
          </span>
          <div className="qc-checkin-placeholder__title">Chế độ kiểm tra từ xa</div>
          <div className="qc-checkin-placeholder__desc">
            {canExecute ? 'Bấm bắt đầu để mở bảng tiêu chí chấm điểm.' : 'Phiếu được thực hiện từ xa.'}
          </div>
        </div>
      ) : showMap ? (
        <CheckinTileMap
          userLat={canVerify ? geoFix?.lat : undefined}
          userLng={canVerify ? geoFix?.lng : undefined}
          accuracy={canVerify ? accuracy : undefined}
          targetLat={restaurantLat}
          targetLng={restaurantLng}
          targetName={restaurantName}
          checkinRadiusM={checkinRadiusM}
          onRefreshGeo={canVerify && !locating && !isPending ? onRetryGeo : undefined}
        />
      ) : null}

      {!isRemote && (!hasTarget || !hasRadius) && (
        <div className="qc-checkin-note">Nhà hàng chưa đủ cấu hình để xác minh GPS.</div>
      )}

      {failed && (
        <div className="qc-checkin-note" role="status">
          <p>{geoError ?? (accuracy == null ? 'Chưa lấy được vị trí GPS.' : `GPS sai số khoảng ${accuracy} m. Hãy ra chỗ thoáng và thử lại.`)}</p>
          {onRetryGeo && (
            <button type="button" className="qc-checkin-retry-btn" onClick={onRetryGeo} disabled={isPending}>
              <ReloadOutlined aria-hidden="true" /> Thử lấy lại GPS
            </button>
          )}
        </div>
      )}

      {/* Thanh kết quả đối chiếu bán kính Geofence trực tiếp */}
      {distanceM != null && hasRadius && (
        <div
          className={
            inRadius ? 'qc-checkin-geofence qc-checkin-geofence--ok' : 'qc-checkin-geofence qc-checkin-geofence--out'
          }
        >
          {inRadius ? <CheckCircleFilled /> : <ExclamationCircleFilled />}
          <span>
            {inRadius ? (
              <>
                <strong>Trong bán kính nhà hàng</strong> · Cách khoảng {formatDistance(distanceM)} (bán kính {checkinRadiusM} m)
              </>
            ) : (
              <>
                <strong>Ngoài bán kính nhà hàng</strong> · Cách khoảng {formatDistance(distanceM)} (bán kính {checkinRadiusM} m). Biên bản sẽ ghi nhận vị trí ngoài bán kính.
              </>
            )}
          </span>
        </div>
      )}

      {canConfirmFix && (
        <div className="qc-checkin-note" role="status">
          <strong>Vị trí đo lại có đúng với nơi bạn đang đứng?</strong>
          <p>{differs
            ? `Hai lần đo lệch ${formatDistance(changeM)}. Hãy kiểm tra điểm trên bản đồ hoặc đo lại.`
            : nearBoundary
              ? 'Vị trí nằm sát ranh giới bán kính. Sai số GPS có thể ảnh hưởng kết quả đối chiếu.'
              : `Kiểm tra điểm trên bản đồ. Sai số lần đo mới là khoảng ${accuracy} m.`}</p>
          {onRetryGeo && (
            <button type="button" className="qc-checkin-retry-btn" onClick={onRetryGeo} disabled={isPending}>
              <ReloadOutlined aria-hidden="true" /> Đo lại GPS
            </button>
          )}
        </div>
      )}

      {canExecute ? (
        <button
          type="button"
          className="qc-checkin-btn"
          disabled={isPending || (canVerify && locating)}
          onClick={onCheckin}
        >
          {actionLabel}
        </button>
      ) : (
        <div className="qc-checkin-readonly">
          <LockOutlined />
          <span>Phiếu này được phân công cho <strong>{inspectorName || 'chuyên viên KSVH'}</strong> · Tài khoản của bạn chỉ có quyền xem.</span>
        </div>
      )}
    </div>
  )
}
