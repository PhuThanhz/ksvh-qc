import { mobileToast } from '@/components/feedback/mobileFeedback'
import { BellFilled } from '@ant-design/icons'
import { Button, CenterPopup } from 'antd-mobile'
import { useEffect, useState } from 'react'
import { usePushNotifications } from '@/features/notifications/hooks/usePushNotifications'

/** Lưu lúc bấm "Để sau" (không phải dữ liệu nhạy cảm) – hỏi lại sau 7 ngày. */
const DISMISS_KEY = 'ksvh.push-invite.dismissed-at'
const ASK_AGAIN_MS = 7 * 24 * 60 * 60 * 1000
const SHOW_DELAY_MS = 2500

function recentlyDismissed(): boolean {
  const at = Number(localStorage.getItem(DISMISS_KEY) ?? 0)
  return Date.now() - at < ASK_AGAIN_MS
}

/**
 * Lời mời nhẹ ở /qc: thiết bị hỗ trợ nhưng chưa bật → hỏi một lần, có "Để sau".
 * Hộp thoại xin quyền của trình duyệt chỉ hiện khi người dùng bấm "Bật thông báo".
 */
export function PushInvite() {
  const { serverEnabled, status, enable } = usePushNotifications()
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (!serverEnabled || status !== 'off' || recentlyDismissed()) return
    const timer = setTimeout(() => setVisible(true), SHOW_DELAY_MS)
    return () => clearTimeout(timer)
  }, [serverEnabled, status])

  const later = () => {
    localStorage.setItem(DISMISS_KEY, String(Date.now()))
    setVisible(false)
  }

  const accept = async () => {
    try {
      const ok = await enable.mutateAsync()
      setVisible(false)
      if (ok) mobileToast.success('Đã bật thông báo')
      else later()
    } catch {
      mobileToast.fail('Không bật được thông báo, thử lại trong Cài đặt thông báo')
    }
  }

  return (
    <CenterPopup visible={visible} onMaskClick={later} bodyClassName="push-invite">
      <span className="push-invite__icon" aria-hidden="true"><BellFilled /></span>
      <h2 className="push-invite__title">Bật thông báo</h2>
      <p className="push-invite__text">Nhận ngay việc mới, nhắc lịch và lỗi cần khắc phục, kể cả khi đã đóng ứng dụng.</p>
      <Button block className="qc-btn qc-btn--filled" loading={enable.isPending} onClick={() => void accept()}>
        Bật thông báo
      </Button>
      <button type="button" className="push-invite__later" onClick={later}>Để sau</button>
    </CenterPopup>
  )
}
