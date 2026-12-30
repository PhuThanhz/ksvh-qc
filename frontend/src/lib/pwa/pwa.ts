/**
 * Hạ tầng PWA (cài lên màn hình chính như app): không phụ thuộc React hay features.
 * - Bắt sự kiện `beforeinstallprompt` (Chrome/Edge/Android) để tự mở hộp thoại cài.
 * - Đăng ký Service Worker và báo khi có phiên bản mới (dev cũng đăng ký để thử thông báo đẩy).
 * - Trạng thái mở bảng hướng dẫn cài (iPhone/iPad phải cài thủ công qua Safari).
 * Gọi `initPwa()` một lần trong main.tsx, trước khi render.
 */

import { watchScreenGap } from './screen-gap'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

/**
 * Nơi đang mở web, quyết định cách cài:
 * - chromium: Chrome/Edge/Samsung (máy tính, Android) – có hộp thoại cài 1 chạm khi đủ điều kiện.
 * - ios-safari / ios-other: iPhone/iPad – Apple không cho web tự cài, phải qua nút Chia sẻ.
 * - mac-safari: Safari trên Mac (Sonoma trở lên) – Tệp → Thêm vào Dock.
 * - in-app: trình duyệt trong Zalo/Facebook/Messenger – không cài được, phải mở bằng trình duyệt thật.
 * - firefox: Firefox máy tính – không hỗ trợ cài web app.
 */
export type PwaPlatform = 'chromium' | 'ios-safari' | 'ios-other' | 'mac-safari' | 'in-app' | 'firefox'

export interface PwaState {
  /** Trình duyệt cho phép mở hộp thoại cài ngay (Chrome/Edge/Android). */
  canPrompt: boolean
  /** Đang chạy như app đã cài (mở từ màn hình chính). */
  isStandalone: boolean
  platform: PwaPlatform
  /** Có phiên bản mới đã tải xong, cần tải lại trang để dùng. */
  updateAvailable: boolean
  /** Bảng hướng dẫn cài đang mở. */
  guideOpen: boolean
}

declare global {
  interface Window {
    /** Sự kiện cài tới trước khi ứng dụng tải xong, do đoạn script trong index.html giữ lại. */
    __ksvhInstallPrompt?: Event
  }
}

/** Chờ tín hiệu cài tối đa chừng này sau khi bấm (Chrome chỉ cho mở hộp thoại trong vài giây sau cú bấm). */
const PROMPT_WAIT_MS = 1500

let deferredPrompt: BeforeInstallPromptEvent | null = null
const listeners = new Set<() => void>()

const PLATFORMS: readonly PwaPlatform[] = ['chromium', 'ios-safari', 'ios-other', 'mac-safari', 'in-app', 'firefox']

function detectPlatform(): PwaPlatform {
  // Chỉ dev: giả lập trình duyệt để xem giao diện cài, vd. /qc?pwaPlatform=ios-safari
  if (import.meta.env.DEV) {
    const forced = new URLSearchParams(window.location.search).get('pwaPlatform')
    const match = PLATFORMS.find((p) => p === forced)
    if (match) return match
  }
  const ua = navigator.userAgent
  if (/Zalo|FBAN|FBAV|FB_IAB|Instagram|Line\//i.test(ua)) return 'in-app'
  // iPadOS 13+ tự nhận là Mac nhưng có màn hình cảm ứng.
  const isIos = /iPad|iPhone|iPod/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1)
  if (isIos) return /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua) ? 'ios-other' : 'ios-safari'
  if (/Firefox\//.test(ua)) return 'firefox'
  if (ua.includes('Macintosh') && ua.includes('Safari/') && !/Chrome|Chromium|Edg\//.test(ua)) return 'mac-safari'
  return 'chromium'
}

function detectStandalone(): boolean {
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true
  return iosStandalone || window.matchMedia('(display-mode: standalone)').matches
}

let state: PwaState = {
  canPrompt: false,
  isStandalone: false,
  platform: 'chromium',
  updateAvailable: false,
  guideOpen: false,
}

function setState(patch: Partial<PwaState>) {
  state = { ...state, ...patch }
  listeners.forEach((l) => l())
}

export function subscribePwa(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getPwaState(): PwaState {
  return state
}

function waitForPrompt(): Promise<void> {
  return new Promise((resolve) => {
    const finish = () => {
      window.clearTimeout(timer)
      window.removeEventListener('beforeinstallprompt', finish)
      resolve()
    }
    const timer = window.setTimeout(finish, PROMPT_WAIT_MS)
    window.addEventListener('beforeinstallprompt', finish)
  })
}

/** Mở hộp thoại cài của trình duyệt nếu có; không có (iPhone/iPad, Safari, Firefox) thì mở bảng hướng dẫn. */
export async function requestInstall(): Promise<void> {
  if (!deferredPrompt && state.platform === 'chromium') await waitForPrompt()
  if (!deferredPrompt) {
    setState({ guideOpen: true })
    return
  }
  const promptEvent = deferredPrompt
  deferredPrompt = null
  setState({ canPrompt: false })
  try {
    await promptEvent.prompt()
    await promptEvent.userChoice
  } catch {
    setState({ guideOpen: true }) // trình duyệt từ chối mở hộp thoại
  }
}

export function closeInstallGuide(): void {
  setState({ guideOpen: false })
}

export function reloadForUpdate(): void {
  window.location.reload()
}

function registerServiceWorker() {
  // Dev cũng đăng ký: thông báo đẩy cần service worker (SW không cache mã nguồn dev, chỉ /assets và icon).
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return
  // Trang đã có SW điều khiển từ trước → lần đổi controller sau là bản mới (không tính lần cài đầu tiên).
  const hadController = Boolean(navigator.serviceWorker.controller)
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController) setState({ updateAvailable: true })
  })
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((registration) => {
        // Kiểm tra bản mới mỗi khi người dùng quay lại app (mở từ nền).
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') void registration.update().catch(() => {})
        })
      })
      .catch(() => {})
  })
}

export function initPwa(): void {
  deferredPrompt = (window.__ksvhInstallPrompt as BeforeInstallPromptEvent | undefined) ?? null
  state = { ...state, platform: detectPlatform(), isStandalone: detectStandalone(), canPrompt: deferredPrompt !== null }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault() // tự hiện nút "Cài ứng dụng" của mình thay cho thanh gợi ý mặc định
    deferredPrompt = e as BeforeInstallPromptEvent
    setState({ canPrompt: true })
  })
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null
    setState({ canPrompt: false, isStandalone: true, guideOpen: false })
  })
  window.matchMedia('(display-mode: standalone)').addEventListener('change', (e) => {
    setState({ isStandalone: e.matches })
  })

  if (state.isStandalone && state.platform.startsWith('ios')) watchScreenGap()

  registerServiceWorker()
}
