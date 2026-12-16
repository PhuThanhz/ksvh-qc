/** Công thức tính khoảng cách & chiếu toạ độ Web Mercator cho bản đồ check-in GPS. */

export const TILE_SIZE = 256

/** Tính khoảng cách đường chim bay (mét) giữa 2 toạ độ theo Haversine. */
export function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

/** Định dạng khoảng cách thân thiện kiểu Apple Maps ("45 m" hoặc "8,4 km"). */
export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`
  return `${(meters / 1000).toFixed(1).replace('.', ',')} km`
}

export function latLngToTileFloat(lat: number, lng: number, zoom: number) {
  const n = 2 ** zoom
  const x = ((lng + 180) / 360) * n
  const rad = (lat * Math.PI) / 180
  const y = ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n
  return { x, y }
}

/** Tính mức zoom phù hợp nhất để cả 2 điểm nằm gọn trong khung nhìn bản đồ. */
export function fitZoomForTwoPoints(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
  viewportWidth = 340,
  viewportHeight = 150,
): number {
  for (let z = 17; z >= 9; z -= 1) {
    const p1 = latLngToTileFloat(lat1, lng1, z)
    const p2 = latLngToTileFloat(lat2, lng2, z)
    const dx = Math.abs(p1.x - p2.x) * TILE_SIZE
    const dy = Math.abs(p1.y - p2.y) * TILE_SIZE
    if (dx <= viewportWidth * 0.56 && dy <= viewportHeight * 0.5) return z
  }
  return 9
}

export function metersToPixels(meters: number, lat: number, zoom: number): number {
  const metersPerPx = (156543.03392 * Math.cos((lat * Math.PI) / 180)) / 2 ** zoom
  return meters / metersPerPx
}

const GOOGLE_SERVERS = ['0', '1', '2', '3'] as const

export function buildMapTileUrl(
  tx: number,
  ty: number,
  zoom: number,
  satellite: boolean,
  useOsmFallback: boolean,
): string {
  const max = 2 ** zoom
  const wrappedX = ((tx % max) + max) % max
  if (useOsmFallback) return `https://tile.openstreetmap.org/${zoom}/${wrappedX}/${ty}.png`
  const server = GOOGLE_SERVERS[Math.abs(wrappedX + ty) % GOOGLE_SERVERS.length]
  return `https://mt${server}.google.com/vt/lyrs=${satellite ? 'y' : 'm'}&hl=vi&x=${wrappedX}&y=${ty}&z=${zoom}&scale=2`
}
