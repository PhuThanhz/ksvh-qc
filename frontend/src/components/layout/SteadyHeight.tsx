import { useEffect, useRef, type ReactNode } from 'react'

/**
 * Giữ chiều cao lớn nhất đã từng hiển thị khi đổi tab / bộ lọc bên trong, để phần trang phía dưới và vị trí cuộn không bị giật.
 * Đổi bề ngang (xoay iPad, đổi cỡ cửa sổ) thì đo lại từ đầu.
 */
export function SteadyHeight({ children }: { children: ReactNode }) {
  const outer = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const box = outer.current
    const content = inner.current
    if (!box || !content || typeof ResizeObserver === 'undefined') return
    let width = 0
    let tallest = 0
    const observer = new ResizeObserver(() => {
      if (content.offsetWidth !== width) {
        width = content.offsetWidth
        tallest = 0
      }
      if (content.offsetHeight <= tallest) return
      tallest = content.offsetHeight
      box.style.minHeight = `${tallest}px`
    })
    observer.observe(content)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={outer}>
      <div ref={inner}>{children}</div>
    </div>
  )
}
