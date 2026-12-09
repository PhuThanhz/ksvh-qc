import { BellOutlined } from '@ant-design/icons'
import { Button, CenterPopup, Toast } from 'antd-mobile'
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
      if (ok) Toast.show({ icon: 'success', content: 'Đã bật thông báo' })
      else later()
    } catch {
      Toast.show({ icon: 'fail', content: 'Không bật được thông báo, thử lại trong Cài đặt thông báo' })
    }
  }

  return (
    <CenterPopup visible={visible} onMaskClick={later} style={{ '--max-width': '340px' }}>
      <div style={{ padding: '24px 20px 16px', textAlign: 'center' }}>
        <div
          aria-hidden
          style={{
            width: 56,
            height: 56,
            margin: '0 auto 12px',
            borderRadius: 16,
            display: 'grid',
            placeItems: 'center',
            fontSize: 26,
            color: '#fff',
            background: '#007aff',
          }}
        >
          <BellOutlined />
        </div>
        <div style={{ fontSize: 17, fontWeight: 600, marginBottom: 6 }}>Bật thông báo để nhận việc mới</div>
        <div style={{ fontSize: 14, color: 'var(--adm-color-weak)', lineHeight: 1.5, marginBottom: 18 }}>
          Nhận nhắc lịch chấm, lỗi cần khắc phục và kết quả thẩm định ngay cả khi đang đóng app.
        </div>
        <Button block color="primary" size="large" loading={enable.isPending} onClick={() => void accept()}>
          Bật thông báo
        </Button>
        <Button block fill="none" size="large" onClick={later} style={{ marginTop: 6 }}>
          Để sau
        </Button>
      </div>
    </CenterPopup>
  )
}
