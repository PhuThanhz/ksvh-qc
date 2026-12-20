import { useCallback, type MouseEvent } from 'react'

/** Rê chuột vào chữ bị cắt "…" trong bảng thì hiện đủ nội dung. Gắn một lần ở khung trang quản trị. */
export function useTruncatedTitle() {
  return useCallback((event: MouseEvent<HTMLElement>) => {
    const cell = (event.target as HTMLElement).closest<HTMLElement>('.ant-table-tbody td')
    // Những chữ này đã có tooltip riêng
    if ((event.target as HTMLElement).closest('.cell-clamp-2, .ant-typography-ellipsis')) return
    for (let el = event.target as HTMLElement | null; cell && el; el = el.parentElement) {
      if (el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0 && el.textContent) {
        // Chữ có thể đổi khi sang trang khác nên luôn gán lại
        el.title = el.textContent
        return
      }
      if (el === cell) return
    }
  }, [])
}
