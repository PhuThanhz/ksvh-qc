import {
  EnvironmentFilled,
  GlobalOutlined,
  MinusOutlined,
  PlusOutlined,
  ReloadOutlined,
  ShopOutlined,
} from '@ant-design/icons'
import { useState } from 'react'
import {
  buildMapTileUrl,
  fitZoomForTwoPoints,
  formatDistance,
  haversineMeters,
  latLngToTileFloat,
  metersToPixels,
  TILE_SIZE,
} from './geo.utils'
import { useMapInteraction } from './useMapInteraction'
import { formatDuration, useRoadRoute } from './useRoadRoute'

type FocusMode = 'both' | 'user' | 'target'

interface Props {
  userLat?: number | null
  userLng?: number | null
  accuracy?: number | null
  targetLat?: number | null
  targetLng?: number | null
  targetName?: string
  checkinRadiusM?: number | null
  onRefreshGeo?: () => void
}

const OFFSETS = [-1, 0, 1] as const
const FOCUS_TABS: readonly [FocusMode, string][] = [
  ['both', 'Toàn cảnh'],
  ['user', 'Hiện tại'],
  ['target', 'Điểm đến'],
]

/** Bản đồ check-in 2 điểm (kéo thả tay, cuộn chuột thu phóng, vòng Geofence & chuyển góc nhìn). */
export function CheckinTileMap({
  userLat,
  userLng,
  accuracy,
  targetLat,
  targetLng,
  targetName,
  checkinRadiusM,
  onRefreshGeo,
}: Props) {
  const hasUser = userLat != null && userLng != null
  const hasTarget = targetLat != null && targetLng != null
  const [focus, setFocus] = useState<FocusMode>(hasUser && hasTarget ? 'both' : hasUser ? 'user' : 'target')
  const [satellite, setSatellite] = useState(false)
  const [useOsmFallback, setUseOsmFallback] = useState(false)

  const activeFocus: FocusMode =
    focus === 'both' && !(hasUser && hasTarget)
      ? hasUser ? 'user' : 'target'
      : focus === 'user' && !hasUser
        ? 'target'
        : focus === 'target' && !hasTarget
          ? 'user'
          : focus

  const centerLat =
    activeFocus === 'both' && hasUser && hasTarget
      ? (userLat + targetLat) / 2
      : activeFocus === 'target' && hasTarget
        ? targetLat
        : (userLat ?? targetLat ?? 10.7769)
  const centerLng =
    activeFocus === 'both' && hasUser && hasTarget
      ? (userLng + targetLng) / 2
      : activeFocus === 'target' && hasTarget
        ? targetLng
        : (userLng ?? targetLng ?? 106.7009)

  const baseZoom =
    activeFocus === 'both' && hasUser && hasTarget
      ? fitZoomForTwoPoints(userLat, userLng, targetLat, targetLng)
      : activeFocus === 'target' ? 17 : 16

  const { mapRef, zoom, pan, dragging, applyZoom, resetView, resetPan, onPointerDown, onPointerMove, endDrag } =
    useMapInteraction(baseZoom)

  const baseTile = latLngToTileFloat(centerLat, centerLng, zoom)
  const viewTileX = baseTile.x - pan.dx / TILE_SIZE
  const viewTileY = baseTile.y - pan.dy / TILE_SIZE
  const cx = Math.floor(viewTileX)
  const cy = Math.floor(viewTileY)
  const shiftX = -(TILE_SIZE + (viewTileX - cx) * TILE_SIZE)
  const shiftY = -(TILE_SIZE + (viewTileY - cy) * TILE_SIZE)

  const project = (lat: number, lng: number) => {
    const pt = latLngToTileFloat(lat, lng, zoom)
    return { dx: (pt.x - viewTileX) * TILE_SIZE, dy: (pt.y - viewTileY) * TILE_SIZE }
  }

  const userPt = hasUser ? project(userLat, userLng) : null
  const targetPt = hasTarget ? project(targetLat, targetLng) : null
  const distanceM = hasUser && hasTarget ? haversineMeters(userLat, userLng, targetLat, targetLng) : null
  const roadRoute = useRoadRoute(userLat, userLng, targetLat, targetLng, distanceM)
  const projectedRoute = roadRoute
    ? roadRoute.coords.map(([lng, lat]) => project(lat, lng))
    : null
  const routePoints = projectedRoute
    ? projectedRoute.map((p) => `${p.dx.toFixed(1)},${p.dy.toFixed(1)}`).join(' ')
    : null
  const routeStart = projectedRoute?.[0] ?? null
  const routeEnd = projectedRoute ? projectedRoute[projectedRoute.length - 1] ?? null : null
  const haloDiameter =
    hasUser && accuracy != null
      ? Math.max(38, Math.min(140, Math.round(metersToPixels(accuracy, userLat, zoom) * 2)))
      : 44
  const geofenceDiameter = hasTarget
    ? Math.max(44, Math.min(220, Math.round(metersToPixels(checkinRadiusM ?? 200, targetLat, zoom) * 2)))
    : 0
  const mapsHref = hasTarget
    ? `https://www.google.com/maps/dir/?api=1&destination=${targetLat},${targetLng}`
    : `https://www.google.com/maps?q=${centerLat},${centerLng}`

  return (
    <div
      ref={mapRef}
      className={dragging ? 'qc-checkin-map-wrap qc-checkin-map-wrap--dragging' : 'qc-checkin-map-wrap'}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onDoubleClick={(e) => {
        if ((e.target as HTMLElement).closest('button, a')) return
        applyZoom(1)
      }}
    >
      <div className="qc-checkin-map__tiles" style={{ transform: `translate(${shiftX}px, ${shiftY}px)` }}>
        {OFFSETS.map((dy) =>
          OFFSETS.map((dx) => {
            const tx = cx + dx
            const ty = cy + dy
            return (
              <img
                key={`${zoom}-${satellite ? 's' : 'm'}-${tx}-${ty}-${useOsmFallback ? 'o' : 'g'}`}
                src={buildMapTileUrl(tx, ty, zoom, satellite, useOsmFallback)}
                alt=""
                draggable={false}
                className="qc-checkin-map__tile"
                style={{ left: (dx + 1) * TILE_SIZE, top: (dy + 1) * TILE_SIZE }}
                onError={() => !useOsmFallback && setUseOsmFallback(true)}
              />
            )
          }),
        )}
      </div>

      {userPt && targetPt && (
        <svg className="qc-checkin-map__svg" width="0" height="0" aria-hidden="true">
          {routePoints && routeStart && routeEnd ? (
            <>
              <line x1={userPt.dx} y1={userPt.dy} x2={routeStart.dx} y2={routeStart.dy} stroke="#007aff" strokeWidth="2.5" strokeDasharray="2 5" strokeLinecap="round" opacity="0.7" />
              <line x1={routeEnd.dx} y1={routeEnd.dy} x2={targetPt.dx} y2={targetPt.dy} stroke="#007aff" strokeWidth="2.5" strokeDasharray="2 5" strokeLinecap="round" opacity="0.7" />
              <polyline points={routePoints} fill="none" stroke="#ffffff" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.92" />
              <polyline points={routePoints} fill="none" stroke="#007aff" strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" />
            </>
          ) : (
            <line x1={userPt.dx} y1={userPt.dy} x2={targetPt.dx} y2={targetPt.dy} stroke="#007aff" strokeWidth="2.2" strokeDasharray="5 5" strokeLinecap="round" opacity="0.78" />
          )}
        </svg>
      )}

      {targetPt && (
        <div className="qc-checkin-target" style={{ transform: `translate(calc(-50% + ${targetPt.dx}px), calc(-50% + ${targetPt.dy}px))` }} aria-hidden="true">
          <span className="qc-checkin-target__geofence" style={{ width: geofenceDiameter, height: geofenceDiameter }} />
          <span className="qc-checkin-target__pin"><ShopOutlined /></span>
          {targetName && <span className="qc-checkin-target__label">{targetName}</span>}
        </div>
      )}

      {userPt && (
        <div className="qc-checkin-pin" style={{ transform: `translate(calc(-50% + ${userPt.dx}px), calc(-50% + ${userPt.dy}px))` }} aria-hidden="true">
          <span className="qc-checkin-pin__halo" style={{ width: haloDiameter, height: haloDiameter }} />
          <span className="qc-checkin-pin__pulse" />
          <span className="qc-checkin-pin__dot" />
        </div>
      )}

      <div className="qc-checkin-map__top-left">
        {hasUser && hasTarget && (
          <div className="qc-checkin-map__seg" role="tablist" aria-label="Góc nhìn bản đồ">
            <span
              className="qc-checkin-map__seg-thumb"
              style={{ transform: `translateX(${Math.max(0, FOCUS_TABS.findIndex(([k]) => k === activeFocus)) * 100}%)` }}
              aria-hidden="true"
            />
            {FOCUS_TABS.map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={activeFocus === key}
                className={activeFocus === key ? 'qc-checkin-map__seg-btn qc-checkin-map__seg-btn--active' : 'qc-checkin-map__seg-btn'}
                onClick={() => {
                  setFocus(key)
                  resetView()
                }}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        {!useOsmFallback && (
          <button type="button" className="qc-checkin-map__layer-btn" onClick={() => setSatellite((s) => !s)}>
            <GlobalOutlined />
            <span>{satellite ? 'Bản đồ' : 'Vệ tinh'}</span>
          </button>
        )}
      </div>

      <div className="qc-checkin-map__controls">
        <button type="button" className="qc-checkin-map__ctrl-btn" aria-label="Phóng to" disabled={zoom >= 19} onClick={() => applyZoom(1)}>
          <PlusOutlined />
        </button>
        <button type="button" className="qc-checkin-map__ctrl-btn" aria-label="Thu nhỏ" disabled={zoom <= 9} onClick={() => applyZoom(-1)}>
          <MinusOutlined />
        </button>
        {onRefreshGeo && (
          <button
            type="button"
            className="qc-checkin-map__ctrl-btn"
            aria-label="Định vị lại GPS"
            title="Định vị lại GPS"
            onClick={() => {
              resetPan()
              onRefreshGeo()
            }}
          >
            <ReloadOutlined />
          </button>
        )}
      </div>

      <div className="qc-checkin-map__overlay">
        <span className="qc-checkin-map__coords">
          <EnvironmentFilled style={{ color: '#007aff' }} />
          {roadRoute
            ? `${formatDistance(roadRoute.distanceM)} · ${formatDuration(roadRoute.durationSec)}`
            : distanceM != null
              ? `Cách nhà hàng ${formatDistance(distanceM)}`
              : `${centerLat.toFixed(5)}, ${centerLng.toFixed(5)}`}
        </span>
        <a href={mapsHref} target="_blank" rel="noreferrer" className="qc-checkin-map__link">
          Chỉ đường
        </a>
      </div>
    </div>
  )
}
