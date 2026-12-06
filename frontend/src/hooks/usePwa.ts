import { useSyncExternalStore } from 'react'
import { getPwaState, subscribePwa, type PwaState } from '@/lib/pwa/pwa'

/** Trạng thái cài app (PWA) & phiên bản mới, cập nhật theo sự kiện trình duyệt. */
export function usePwa(): PwaState {
  return useSyncExternalStore(subscribePwa, getPwaState, getPwaState)
}
