import { useSyncExternalStore } from 'react'

const TOUCH_MEDIA_QUERY = '(hover: none) and (pointer: coarse)'

function subscribe(callback: () => void) {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => {}
  const mql = window.matchMedia(TOUCH_MEDIA_QUERY)
  mql.addEventListener('change', callback)
  return () => mql.removeEventListener('change', callback)
}

function getSnapshot() {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia(TOUCH_MEDIA_QUERY).matches
    : false
}

/** Thiết bị cảm ứng thuần (iPad, điện thoại): tránh bọc nút trong Tooltip hover gây nuốt cú chạm đầu trên Safari. */
export function useIsTouchDevice(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, () => false)
}
