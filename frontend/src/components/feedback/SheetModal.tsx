import { Modal, type ModalProps } from 'antd'

/**
 * Hộp thoại nhập liệu dùng chung: nền xám nhạt, tiêu đề ở giữa, nút đóng bên trái, nút chân dạng viên thuốc
 * (xem sheet-form.css). Đi cùng SheetForm + FormSection. Bấm ra ngoài không đóng để tránh mất dữ liệu đang nhập.
 */
export function SheetModal({ className, width = 600, cancelText = 'Huỷ', ...rest }: ModalProps) {
  return (
    <Modal
      centered
      destroyOnHidden
      mask={{ closable: false }}
      width={width}
      cancelText={cancelText}
      className={className ? `sheet-modal ${className}` : 'sheet-modal'}
      {...rest}
    />
  )
}
