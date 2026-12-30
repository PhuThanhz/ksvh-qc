import { CheckOutlined, CloseOutlined, InfoOutlined, LoadingOutlined } from '@ant-design/icons'
import { Dialog, Toast } from 'antd-mobile'
import type { ReactNode } from 'react'

type ToastTone = 'success' | 'error' | 'info' | 'loading'

const TOAST_ICON: Record<ToastTone, ReactNode> = {
  success: <CheckOutlined />,
  error: <CloseOutlined />,
  info: <InfoOutlined />,
  loading: <LoadingOutlined />,
}

/** Viên thông báo trượt xuống từ mép trên, không che phần đang thao tác. */
function show(tone: ToastTone, content: ReactNode, duration: number) {
  Toast.show({
    position: 'top',
    duration,
    maskClassName: 'ios-toast-mask',
    maskClickable: true,
    content: (
      <span className="ios-toast" role={tone === 'error' ? 'alert' : 'status'}>
        <span className={`toast-icon toast-icon--${tone}`} aria-hidden="true">{TOAST_ICON[tone]}</span>
        <span className="ios-toast__text">{content}</span>
      </span>
    ),
  })
}

/** Toast nhanh cho màn hình /qc (bọc antd-mobile Toast). */
export const mobileToast = {
  success: (content: ReactNode, duration = 2200) => show('success', content, duration),
  fail: (content: ReactNode, duration = 3500) => show('error', content, duration),
  info: (content: ReactNode, duration = 2600) => show('info', content, duration),
  loading: (content: ReactNode = 'Đang xử lý…') => show('loading', content, 0),
  clear: () => Toast.clear(),
}

export interface MobileConfirmOptions {
  title: ReactNode
  content?: ReactNode
  confirmText?: string
  cancelText?: string
}

/** Hộp xác nhận cho màn hình điện thoại /qc (trả Promise<boolean> để dùng với await). */
export function confirmMobile({
  title,
  content,
  confirmText = 'Xác nhận',
  cancelText = 'Huỷ',
}: MobileConfirmOptions): Promise<boolean> {
  return Dialog.confirm({
    title,
    content,
    confirmText,
    cancelText,
  })
}
