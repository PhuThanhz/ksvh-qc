import type { MouseEvent } from 'react'

const INTERACTIVE_SELECTOR =
  'button, a, input, select, textarea, label, [role="button"], .ant-checkbox-wrapper, .ant-switch, .ant-select, .col-actions, .cell-filter-link, .cell-title-link'

/**
 * Mở chi tiết khi bấm/chạm vào dòng bảng (đặc biệt tiện trên iPad/cảm ứng).
 * Bỏ qua khi đang bôi đen chữ hoặc bấm vào nút, liên kết, ô chọn.
 */
export function handleTableRowClick(e: MouseEvent<HTMLElement>, onClick: () => void) {
  if (typeof window !== 'undefined' && window.getSelection()?.toString()) return
  const target = e.target as HTMLElement | null
  if (target?.closest(INTERACTIVE_SELECTOR)) return
  onClick()
}
