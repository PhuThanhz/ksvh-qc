/**
 * App cài ra màn hình chính từ trước vẫn giữ kiểu vẽ dưới thanh trạng thái (black-translucent). Ở kiểu đó iOS báo chiều cao
 * thiếu đúng bằng thanh trạng thái nên đáy màn hình hụt một dải. Nhận ra trường hợp này và gắn data-screen-gap lên <html> để CSS chỉnh thanh tab.
 */
const MIN_GAP_PX = 15
/** Vùng an toàn trên cao hơn thanh trạng thái vài px (iPhone có Dynamic Island: 59 và 54). */
const TOLERANCE_PX = 8

export interface ScreenMetrics {
  screenHeight: number
  innerHeight: number
  safeTop: number
}

export function computeScreenGap({ screenHeight, innerHeight, safeTop }: ScreenMetrics): number {
  const gap = screenHeight - innerHeight
  return gap >= MIN_GAP_PX && gap <= safeTop + TOLERANCE_PX ? gap : 0
}

function measure(): void {
  // iOS giữ nguyên screen.width/height khi xoay máy
  const { width, height } = window.screen
  const portrait = window.matchMedia('(orientation: portrait)').matches
  const gap = computeScreenGap({
    screenHeight: portrait ? Math.max(width, height) : Math.min(width, height),
    innerHeight: window.innerHeight,
    safeTop: document.querySelector('.app-statusbar')?.clientHeight ?? 0,
  })
  document.documentElement.toggleAttribute('data-screen-gap', gap > 0)
}

/** Chỉ gọi khi app mở từ màn hình chính của iPhone, iPad. */
export function watchScreenGap(): void {
  measure()
  window.addEventListener('resize', measure)
  window.addEventListener('pageshow', measure)
}
