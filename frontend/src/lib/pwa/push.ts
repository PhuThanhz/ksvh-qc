/**
 * Thông báo đẩy (Web Push) phía trình duyệt: không gọi API, không phụ thuộc React hay features.
 * Chỉ xin quyền khi người dùng bấm (iPhone/iPad bắt buộc, Chrome cũng chặn nếu tự hỏi lúc mở trang).
 */
import { getPwaState } from '@/lib/pwa/pwa'

/**
 * - unsupported: trình duyệt không có Web Push (hoặc trang không chạy HTTPS).
 * - needs-install: iPhone/iPad chỉ nhận thông báo khi mở từ "Màn hình chính" (iOS 16.4+).
 * - denied: người dùng đã chặn, phải tự mở lại trong cài đặt trình duyệt.
 * - off: hỗ trợ nhưng thiết bị này chưa đăng ký.
 * - on: thiết bị này đang nhận thông báo.
 */
export type PushStatus = 'unsupported' | 'needs-install' | 'denied' | 'off' | 'on'

export interface DeviceSubscription {
  endpoint: string
  keys: { p256dh: string; auth: string }
}

/** Tin service worker gửi cho các tab đang mở khi có thông báo mới. */
export const PUSH_MESSAGE_TYPE = 'ksvh-push'

function hasPushApi(): boolean {
  return window.isSecureContext && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
}

function isIos(): boolean {
  const { platform } = getPwaState()
  return platform === 'ios-safari' || platform === 'ios-other'
}

async function registration(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null
  // SW có thể chưa đăng ký xong lúc trang vừa mở → chờ tối đa 5 giây.
  const ready = navigator.serviceWorker.ready
  const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), 5000))
  return Promise.race([ready, timeout])
}

async function currentSubscription(): Promise<PushSubscription | null> {
  if (!hasPushApi()) return null
  const reg = await registration()
  return reg ? reg.pushManager.getSubscription() : null
}

export async function getPushStatus(): Promise<PushStatus> {
  if (!hasPushApi()) return isIos() && !getPwaState().isStandalone ? 'needs-install' : 'unsupported'
  if (Notification.permission === 'denied') return 'denied'
  if (Notification.permission !== 'granted') return 'off'
  return (await currentSubscription()) ? 'on' : 'off'
}

function base64UrlToBytes(value: string): Uint8Array<ArrayBuffer> {
  const base64 = (value + '='.repeat((4 - (value.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(base64)
  const bytes = new Uint8Array(new ArrayBuffer(raw.length))
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
  return bytes
}

function sameKey(sub: PushSubscription, key: Uint8Array): boolean {
  const current = sub.options.applicationServerKey
  if (!current) return false
  const a = new Uint8Array(current)
  return a.length === key.length && a.every((b, i) => b === key[i])
}

function toDevice(sub: PushSubscription): DeviceSubscription {
  const json = sub.toJSON()
  return { endpoint: sub.endpoint, keys: { p256dh: json.keys?.p256dh ?? '', auth: json.keys?.auth ?? '' } }
}

/**
 * Đăng ký nhận push trên thiết bị này. `askPermission` = true chỉ khi gọi từ thao tác bấm của người dùng;
 * false → chỉ đồng bộ lại nếu đã được cấp quyền từ trước (không hiện hộp thoại).
 * Trả về null nếu không được phép.
 */
export async function subscribeDevice(publicKey: string, askPermission: boolean): Promise<DeviceSubscription | null> {
  if (!hasPushApi()) return null
  if (Notification.permission !== 'granted') {
    if (!askPermission || Notification.permission === 'denied') return null
    if ((await Notification.requestPermission()) !== 'granted') return null
  }
  const reg = await registration()
  if (!reg) return null

  const key = base64UrlToBytes(publicKey)
  let sub = await reg.pushManager.getSubscription()
  // Server đổi khoá VAPID → đăng ký cũ vô dụng, phải đăng ký lại.
  if (sub && !sameKey(sub, key)) {
    await sub.unsubscribe().catch(() => false)
    sub = null
  }
  sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key })
  return toDevice(sub)
}

/**
 * Huỷ đăng ký trên trình duyệt; trả về endpoint đã huỷ (để báo server xoá) hoặc null nếu chưa đăng ký.
 * Dùng getRegistration (trả lời ngay) thay cho `ready`: máy không có service worker thì không có gì để huỷ, khỏi chờ.
 */
export async function unsubscribeDevice(): Promise<string | null> {
  if (!hasPushApi()) return null
  const reg = await navigator.serviceWorker.getRegistration().catch(() => undefined)
  const sub = await reg?.pushManager.getSubscription().catch(() => null)
  if (!sub) return null
  const endpoint = sub.endpoint
  await sub.unsubscribe().catch(() => false)
  return endpoint
}

/** Nghe tin từ service worker khi có push mới (để làm mới chuông ngay nếu app đang mở). */
export function onPushMessage(listener: () => void): () => void {
  if (!('serviceWorker' in navigator)) return () => {}
  const handler = (e: MessageEvent) => {
    if ((e.data as { type?: string } | null)?.type === PUSH_MESSAGE_TYPE) listener()
  }
  navigator.serviceWorker.addEventListener('message', handler)
  return () => navigator.serviceWorker.removeEventListener('message', handler)
}
