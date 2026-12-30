import { CloseOutlined } from '@ant-design/icons'
import { CenterPopup, Popup } from 'antd-mobile'
import type { ReactNode } from 'react'
import { useIsMobile } from '@/hooks/useIsMobile'

interface Props {
  open: boolean
  title: string
  applyLabel: string
  onApply: () => void
  onReset: () => void
  onClose: () => void
  children: ReactNode
}

/** Gắn ở khung ngoài của /qc: nằm trên menu trái và thanh dưới mà vẫn dùng được biến màu --ios-*. */
const shellContainer = () => document.querySelector<HTMLElement>('.qc-shell') ?? document.body

/** Khung bộ lọc dùng chung /qc: điện thoại là bảng trượt từ dưới lên, iPad và máy tính là hộp gọn giữa màn hình. */
export function FilterSheet({ open, title, applyLabel, onApply, onReset, onClose, children }: Props) {
  const isMobile = useIsMobile()
  const content = (
    <>
      <div className="qc-filter-sheet__head">
        <h2 className="qc-filter-sheet__title">{title}</h2>
        <button type="button" aria-label="Đóng bộ lọc" className="qc-filter-sheet__close" onClick={onClose}>
          <CloseOutlined aria-hidden="true" />
        </button>
      </div>
      <div className="qc-filter-sheet__body" role="group" aria-label={title}>{children}</div>
      <div className="qc-filter-sheet__foot">
        <button type="button" className="qc-filter-sheet__reset" onClick={onReset}>Đặt lại</button>
        <button type="button" className="qc-filter-sheet__apply" onClick={onApply}>{applyLabel}</button>
      </div>
    </>
  )

  return isMobile ? (
    <Popup visible={open} getContainer={shellContainer} onMaskClick={onClose} position="bottom" bodyClassName="qc-filter-sheet">{content}</Popup>
  ) : (
    <CenterPopup visible={open} getContainer={shellContainer} onMaskClick={onClose} bodyClassName="qc-filter-sheet qc-filter-sheet--dialog">{content}</CenterPopup>
  )
}
