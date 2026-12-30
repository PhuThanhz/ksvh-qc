/**
 * Bản build đặt CSS của app ở cuối trang để màn chờ hiện ngay (splashFirstPlugin trong vite.config.ts).
 * Trước khi vẽ, đưa nó về <head> để đứng TRƯỚC CSS của antd / antd-mobile, giữ đúng thứ tự ưu tiên.
 * Tệp đã có trong bộ nhớ trình duyệt nên gần như không mất thời gian.
 */
export async function settleAppStyles(): Promise<void> {
  // Trang tải theo route có thể đã chèn CSS riêng vào <head>: CSS chung phải đứng trước chúng
  const firstPageStyle = document.head.querySelector('link[rel="stylesheet"]')
  const links = [...document.querySelectorAll<HTMLLinkElement>('body link[rel="stylesheet"]')]
  await Promise.all(
    links.map(
      (link) =>
        new Promise<void>((resolve) => {
          link.addEventListener('load', () => resolve(), { once: true })
          link.addEventListener('error', () => resolve(), { once: true })
          document.head.insertBefore(link, firstPageStyle)
        }),
    ),
  )
}
