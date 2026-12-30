import { CheckOutlined, CloseOutlined, ExclamationOutlined, InfoOutlined } from '@ant-design/icons'
import { App } from 'antd'
import { useMemo, type ReactNode } from 'react'

export interface NotifyOptions {
  title?: ReactNode
  message?: ReactNode
  description?: ReactNode
  duration?: number
}

type Tone = 'success' | 'error' | 'info' | 'warning'

const ICON: Record<Tone, ReactNode> = {
  success: <CheckOutlined />,
  error: <CloseOutlined />,
  info: <InfoOutlined />,
  warning: <ExclamationOutlined />,
}
const DURATION: Record<Tone, number> = { success: 3, info: 3, warning: 4, error: 4.5 }

/** Toast ở giữa thanh đầu trang (chỗ trống, không che nút nào): một thẻ gọn, biểu tượng tròn, chữ nằm cùng hàng (xem styles/toast.css). */
export function useNotify() {
  const { notification, message } = App.useApp()

  return useMemo(() => {
    const open = (tone: Tone, { title, message: msg, description, duration }: NotifyOptions) =>
      notification.open({
        title: title ?? msg,
        description,
        icon: <span className={`toast-icon toast-icon--${tone}`}>{ICON[tone]}</span>,
        className: 'app-toast',
        placement: 'top',
        duration: duration ?? DURATION[tone],
        role: tone === 'error' ? 'alert' : 'status',
      })
    const say = (tone: Tone) => (title: ReactNode, duration?: number) => open(tone, { title, duration })
    const tell = (tone: Tone) => (options: NotifyOptions) => open(tone, options)
    return {
      success: say('success'),
      error: say('error'),
      info: say('info'),
      warning: say('warning'),
      loading: (content: ReactNode, duration = 0) => message.loading(content, duration),
      notifySuccess: tell('success'),
      notifyError: tell('error'),
      notifyInfo: tell('info'),
      notifyWarning: tell('warning'),
    }
  }, [notification, message])
}
