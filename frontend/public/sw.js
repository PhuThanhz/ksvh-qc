const CACHE_NAME = 'ksvh-qc-static-__BUILD_ID__'
const STATIC_ASSETS = [
  '/manifest.webmanifest',
  '/favicon.svg',
  '/icon-192.png',
  '/icon-512.png',
  '/apple-touch-icon.png',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  )
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key)
          }
        })
      )
    )
  )
  self.clients.claim()
})

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)

  // TUYỆT ĐỐI KHÔNG CACHE API HOẶC CÁC YÊU CẦU DỮ LIỆU ĐỘNG / PHI-GET
  if (event.request.method !== 'GET' || url.pathname.startsWith('/api/') || url.pathname.startsWith('/v3/')) {
    return
  }

  // 1. Điều hướng SPA (Navigation) và index.html: Network-First
  // Khi có mạng: tải bản mới nhất từ server và cập nhật cache cho lần sau
  // Khi mất mạng: trả về index.html từ cache để ứng dụng hoạt động offline bình thường
  if (event.request.mode === 'navigate' || url.pathname === '/' || url.pathname === '/index.html') {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response.ok) {
            // Mỗi lần ghi cache cần một bản sao riêng (body của Response chỉ đọc được một lần).
            const forRequest = response.clone()
            const forIndex = response.clone()
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, forRequest)
              cache.put('/index.html', forIndex)
            })
          }
          return response
        })
        .catch(() => {
          return caches.match(event.request).then((cached) => {
            return cached || caches.match('/index.html')
          })
        })
    )
    return
  }

  // 2. Tài nguyên tĩnh đã được hash (/assets/) hoặc các icon cố định: Cache-First, fallback Network
  if (url.pathname.startsWith('/assets/') || STATIC_ASSETS.includes(url.pathname)) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached
        return fetch(event.request).then((response) => {
          if (response.ok) {
            const clone = response.clone()
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone))
          }
          return response
        })
      })
    )
    return
  }
})

// ---- Thông báo đẩy (Web Push) ----
// Server gửi JSON: { title, body, link, notificationId, tag }. Hiện cả khi app đang đóng.
self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data ? event.data.json() : {}
  } catch {
    data = { body: event.data ? event.data.text() : '' }
  }
  const title = data.title || 'KSVH QC'
  const options = {
    body: data.body || '',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    tag: data.tag || undefined,
    renotify: Boolean(data.tag),
    data: { link: typeof data.link === 'string' ? data.link : '/' },
  }
  event.waitUntil(
    Promise.all([
      self.registration.showNotification(title, options),
      // App đang mở → báo để chuông làm mới ngay, không chờ 60 giây.
      self.clients
        .matchAll({ type: 'window', includeUncontrolled: true })
        .then((clients) => clients.forEach((c) => c.postMessage({ type: 'ksvh-push' }))),
    ])
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  // Chỉ mở đường dẫn cùng trang web, không cho thông báo dẫn ra ngoài.
  let target = new URL('/', self.location.origin)
  try {
    const url = new URL(event.notification.data?.link || '/', self.location.origin)
    if (url.origin === self.location.origin) target = url
  } catch {
    // giữ trang chủ
  }
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (clients) => {
      const client = clients.find((c) => new URL(c.url).origin === self.location.origin)
      if (client) {
        await client.focus()
        if ('navigate' in client) {
          return client.navigate(target.href).catch(() => self.clients.openWindow(target.href))
        }
        return undefined
      }
      return self.clients.openWindow(target.href)
    })
  )
})
