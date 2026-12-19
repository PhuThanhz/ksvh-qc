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
  const [result, setResult] = useState<{ url: string; route: RoadRoute } | null>(null)

  // Làm tròn 4 chữ số thập phân (~11m) để tránh gọi lại liên tục khi GPS dao động nhẹ
  const uLat = userLat != null ? Number(userLat.toFixed(4)) : null
  const uLng = userLng != null ? Number(userLng.toFixed(4)) : null
  const tLat = targetLat != null ? Number(targetLat.toFixed(4)) : null
  const tLng = targetLng != null ? Number(targetLng.toFixed(4)) : null
  const url = uLat != null && uLng != null && tLat != null && tLng != null && (straightDistanceM ?? 0) > 200
    ? `https://router.project-osrm.org/route/v1/driving/${uLng},${uLat};${tLng},${tLat}?overview=full&geometries=geojson`
    : null

  useEffect(() => {
    if (!url) return
    const ctrl = new AbortController()
    const timer = window.setTimeout(() => ctrl.abort(), 5000)

    fetch(url, { signal: ctrl.signal })
      .then((res) => (res.ok ? (res.json() as Promise<OsrmResponse>) : null))
      .then((data) => {
        const first = data?.code === 'Ok' ? data.routes?.[0] : undefined
        const coords = first?.geometry?.coordinates
        if (!ctrl.signal.aborted && first && coords && coords.length >= 2) {
          setResult({ url, route: { coords, distanceM: first.distance, durationSec: first.duration } })
        }
      })
      .catch(() => undefined)
      .finally(() => window.clearTimeout(timer))

    return () => {
      window.clearTimeout(timer)
      ctrl.abort()
    }
  }, [url])

  return result?.url === url ? result.route : null
}
