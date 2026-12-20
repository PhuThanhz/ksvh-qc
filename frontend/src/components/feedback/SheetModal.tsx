import { Modal, type ModalProps } from 'antd'

export interface SheetModalProps extends ModalProps {
  /** Có tab bên trong: giữ chiều cao cố định để chuyển tab không bị co giãn. */
  steady?: boolean
}

/**
 * Hộp thoại nhập liệu dùng chung: nền xám nhạt, tiêu đề ở giữa, nút đóng bên trái, nút chân dạng viên thuốc
 * (xem sheet-form.css). Đi cùng SheetForm + FormSection. Bấm ra ngoài không đóng để tránh mất dữ liệu đang nhập.
 */
export function SheetModal({ className, width = 600, cancelText = 'Huỷ', steady, ...rest }: SheetModalProps) {
  return (
    <Modal
      centered
      destroyOnHidden
      mask={{ closable: false }}
      width={width}
      cancelText={cancelText}
      className={['sheet-modal', steady && 'sheet-modal--steady', className].filter(Boolean).join(' ')}
      {...rest}
    />
  )
}
