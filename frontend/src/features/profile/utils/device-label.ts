/** Mô tả ngắn thiết bị từ User-Agent, vd "Chrome · macOS", "Safari · iPhone". Không cần chính xác tuyệt đối. */
export function deviceLabel(userAgent: string | null | undefined): string {
  if (!userAgent) return 'Thiết bị không rõ'
  const ua = userAgent
  const os = /iPhone/.test(ua)
    ? 'iPhone'
    : /iPad/.test(ua)
      ? 'iPad'
      : /Android/.test(ua)
        ? 'Android'
        : /Windows/.test(ua)
          ? 'Windows'
          : /Mac OS X|Macintosh/.test(ua)
            ? 'macOS'
            : /Linux/.test(ua)
              ? 'Linux'
              : null
  const browser = /Edg\//.test(ua)
    ? 'Edge'
    : /OPR\/|Opera/.test(ua)
      ? 'Opera'
      : /SamsungBrowser/.test(ua)
        ? 'Samsung Internet'
        : /Zalo/i.test(ua)
          ? 'Zalo'
          : /CriOS|Chrome\//.test(ua)
            ? 'Chrome'
            : /FxiOS|Firefox\//.test(ua)
              ? 'Firefox'
              : /Safari\//.test(ua)
                ? 'Safari'
                : null
  if (browser && os) return `${browser} · ${os}`
  return browser ?? os ?? 'Trình duyệt khác'
}

/** true nếu là điện thoại/máy tính bảng (chọn biểu tượng). */
export function isMobileDevice(userAgent: string | null | undefined): boolean {
  return !!userAgent && /iPhone|iPad|Android|Mobile/.test(userAgent)
}
