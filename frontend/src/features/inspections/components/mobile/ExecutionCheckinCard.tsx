import {
  CheckCircleFilled,
  CompassOutlined,
  EnvironmentFilled,
  ExclamationCircleFilled,
  LockOutlined,
  PlayCircleFilled,
  ReloadOutlined,
  SendOutlined,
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
  geoStatus: GeoStatus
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
  geoStatus,
  isPending,
  onCheckin,
  onRetryGeo,
}: Props) {
  const isBlocked = geoStatus === 'denied' || geoStatus === 'unavailable' || geoStatus === 'insecure'
  const accuracy = geoFix ? Math.round(geoFix.accuracy) : null
  const hasTarget = restaurantLat != null && restaurantLng != null
  const showMap = !isRemote && (geoFix != null || hasTarget)

  const radiusM = checkinRadiusM ?? 200
  const distanceM =
    geoFix && hasTarget ? haversineMeters(geoFix.lat, geoFix.lng, restaurantLat, restaurantLng) : null
  const inRadius = distanceM != null ? distanceM <= radiusM : null

  return (
    <div className="qc-checkin-card">
      <div className="qc-checkin-card__head">
        <div>
          <div className="qc-checkin-card__title">
            {isRemote ? 'Kiểm tra từ xa' : 'Xác minh vị trí & Bắt đầu'}
          </div>
          <div className="qc-checkin-card__sub">
            {isRemote
              ? 'Không yêu cầu định vị GPS tại nhà hàng'
              : 'Đối chiếu vị trí hiện tại với toạ độ mục tiêu của nhà hàng'}
          </div>
        </div>
        {!isRemote && (
          <span
            className={[
              'qc-checkin-status',
              geoFix
                ? 'qc-checkin-status--ok'
                : isBlocked
                  ? 'qc-checkin-status--warn'
                  : 'qc-checkin-status--loading',
            ].join(' ')}
          >
            {geoFix ? (
              <>
                <CheckCircleFilled /> ±{accuracy}m
              </>
            ) : isBlocked ? (
              <>
                <ExclamationCircleFilled /> Chưa có GPS
              </>
            ) : (
              <>
                <CompassOutlined spin /> Đang định vị
              </>
            )}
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
            Bấm nút bên dưới để mở bảng tiêu chí chấm điểm ngay lập tức.
          </div>
        </div>
      ) : showMap ? (
        <CheckinTileMap
          userLat={geoFix?.lat}
          userLng={geoFix?.lng}
          accuracy={accuracy}
          targetLat={restaurantLat}
          targetLng={restaurantLng}
          targetName={restaurantName}
          checkinRadiusM={checkinRadiusM}
          onRefreshGeo={onRetryGeo}
        />
      ) : (
        <div className={isBlocked ? 'qc-checkin-placeholder qc-checkin-placeholder--warn' : 'qc-checkin-placeholder'}>
          <div className="qc-checkin-radar">
            {!isBlocked && <span className="qc-checkin-radar__ring" />}
            <span className="qc-checkin-radar__icon">
              {isBlocked ? <ExclamationCircleFilled /> : <EnvironmentFilled />}
            </span>
          </div>
          <div className="qc-checkin-placeholder__title">
            {isBlocked ? 'Chưa lấy được vị trí GPS' : 'Đang dò tín hiệu GPS...'}
          </div>
          <div className="qc-checkin-placeholder__desc">
            {isBlocked
              ? 'Bạn vẫn có thể bắt đầu chấm điểm; biên bản sẽ được gắn nhãn "Chưa xác minh vị trí".'
              : 'Vui lòng cho phép trình duyệt truy cập vị trí để xác minh khoảng cách tại nhà hàng.'}
          </div>
          {isBlocked && onRetryGeo && (
            <button type="button" className="qc-checkin-retry-btn" onClick={onRetryGeo}>
              <ReloadOutlined /> Thử lấy lại GPS
            </button>
          )}
        </div>
      )}

      {/* Thanh kết quả đối chiếu bán kính Geofence trực tiếp */}
      {!isRemote && distanceM != null && (
        <div
          className={
            inRadius ? 'qc-checkin-geofence qc-checkin-geofence--ok' : 'qc-checkin-geofence qc-checkin-geofence--out'
          }
        >
          {inRadius ? <CheckCircleFilled /> : <ExclamationCircleFilled />}
          <span>
            {inRadius ? (
              <>
                <strong>Trong bán kính hợp lệ</strong> · Cách nhà hàng {formatDistance(distanceM)} (cho phép {radiusM} m)
              </>
            ) : (
              <>
                <strong>Ngoài bán kính nhà hàng</strong> · Cách {formatDistance(distanceM)} (vượt giới hạn {radiusM} m). Vẫn được chấm nhưng biên bản sẽ tự gắn cờ.
              </>
            )}
          </span>
        </div>
      )}

      {!isRemote && distanceM == null && (
        <div className="qc-checkin-note">
          Nếu đứng ngoài bán kính nhà hàng ({radiusM} m), hệ thống vẫn cho chấm nhưng sẽ tự gắn cờ{' '}
          <strong>Ngoài bán kính</strong> kèm khoảng cách lệch trên biên bản.
        </div>
      )}

      {(() => {
        const mapsUrl =
          !isRemote && hasTarget
            ? `https://www.google.com/maps/dir/?api=1&destination=${restaurantLat},${restaurantLng}`
            : null
        return canExecute ? (
          <div className="qc-checkin-actions">
            {mapsUrl && (
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="qc-checkin-nav-btn"
                title="Mở Google Maps chỉ đường tới nhà hàng"
              >
                <SendOutlined />
                <span>Chỉ đường</span>
              </a>
            )}
            <button
              type="button"
              className="qc-checkin-btn"
              disabled={isPending}
              onClick={onCheckin}
            >
              <PlayCircleFilled />
              <span>{isPending ? 'Đang khởi tạo phiên chấm...' : 'Bắt đầu kiểm tra'}</span>
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {mapsUrl && (
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="qc-checkin-nav-btn qc-checkin-nav-btn--full"
              >
                <SendOutlined />
                <span>Chỉ đường Google Maps</span>
              </a>
            )}
            <div className="qc-checkin-readonly">
              <LockOutlined />
              <span>
                Phiếu này được phân công cho <strong>{inspectorName || 'chuyên viên KSVH'}</strong> · Tài khoản của bạn chỉ có quyền xem.
              </span>
            </div>
          </div>
        )
      })()}
    </div>
  )
}
