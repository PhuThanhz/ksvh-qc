import { useEffect, useState } from 'react'

export interface RoadRoute {
  /** Mảng toạ độ [lng, lat] theo chuẩn GeoJSON từ OSRM. */
  coords: [number, number][]
  distanceM: number
  durationSec: number
}

interface OsrmResponse {
  code?: string
  routes?: Array<{
    distance: number
    duration: number
    geometry?: { coordinates?: [number, number][] }
  }>
}

/** Định dạng thời gian di chuyển dự kiến ("~12 phút" hoặc "~1 giờ 15 phút"). */
export function formatDuration(seconds: number): string {
  const mins = Math.max(1, Math.round(seconds / 60))
  if (mins < 60) return `~${mins} phút`
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return m > 0 ? `~${h}g ${m}p` : `~${h} giờ`
}

/** Lấy tuyến đường chạy xe thực tế miễn phí từ OSRM khi đứng xa nhà hàng (> 200m). */
export function useRoadRoute(
  userLat?: number | null,
  userLng?: number | null,
  targetLat?: number | null,
  targetLng?: number | null,
  straightDistanceM?: number | null,
): RoadRoute | null {
  const [route, setRoute] = useState<RoadRoute | null>(null)
  const shouldFetch =
    userLat != null &&
    userLng != null &&
    targetLat != null &&
    targetLng != null &&
    straightDistanceM != null &&
    straightDistanceM > 200

  // Làm tròn 4 chữ số thập phân (~11m) để tránh gọi lại liên tục khi GPS dao động nhẹ
  const uLat = userLat != null ? Number(userLat.toFixed(4)) : null
  const uLng = userLng != null ? Number(userLng.toFixed(4)) : null
  const tLat = targetLat != null ? Number(targetLat.toFixed(4)) : null
  const tLng = targetLng != null ? Number(targetLng.toFixed(4)) : null

  useEffect(() => {
    if (!shouldFetch || uLat == null || uLng == null || tLat == null || tLng == null) return
    const ctrl = new AbortController()
    const timer = window.setTimeout(() => ctrl.abort(), 5000)
    const url = `https://router.project-osrm.org/route/v1/driving/${uLng},${uLat};${tLng},${tLat}?overview=full&geometries=geojson`

    fetch(url, { signal: ctrl.signal })
      .then((res) => (res.ok ? (res.json() as Promise<OsrmResponse>) : null))
      .then((data) => {
        const first = data?.code === 'Ok' ? data.routes?.[0] : undefined
        const coords = first?.geometry?.coordinates
        if (first && coords && coords.length >= 2) {
          setRoute({ coords, distanceM: first.distance, durationSec: first.duration })
        } else {
          setRoute(null)
        }
      })
      .catch(() => setRoute(null))
      .finally(() => window.clearTimeout(timer))

    return () => {
      window.clearTimeout(timer)
      ctrl.abort()
    }
  }, [shouldFetch, uLat, uLng, tLat, tLng])

  return shouldFetch ? route : null
}
