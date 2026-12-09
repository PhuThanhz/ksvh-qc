import { BellOutlined, SendOutlined } from '@ant-design/icons'
import { Alert, App, Button, Card, Spin, Switch, Typography } from 'antd'
import { usePushNotifications } from '@/features/notifications/hooks/usePushNotifications'
import { getErrorMessage } from '@/lib/http'
import { requestInstall } from '@/lib/pwa/pwa'

const { Text } = Typography

/** Mục "Thông báo trên thiết bị này": hiện cả khi đã đóng app (Web Push). Bật/tắt riêng từng máy. */
export function PushDeviceCard() {
  const { message } = App.useApp()
  const { serverEnabled, status, enable, disable, sendTest } = usePushNotifications()
  const busy = enable.isPending || disable.isPending

  const toggle = async (checked: boolean) => {
    try {
      if (!checked) {
        await disable.mutateAsync()
        message.success('Đã tắt thông báo trên thiết bị này')
        return
      }
      const ok = await enable.mutateAsync()
      if (ok) message.success('Đã bật thông báo trên thiết bị này')
      else message.warning('Bạn chưa cho phép hiện thông báo')
    } catch (err) {
      message.error(getErrorMessage(err))
    }
  }

  const test = async () => {
    try {
      const res = await sendTest.mutateAsync()
      if (res.sent > 0) message.success('Đã gửi thử – thông báo sẽ hiện sau vài giây')
      else message.warning('Chưa gửi được tới thiết bị nào, hãy tắt rồi bật lại')
    } catch (err) {
      message.error(getErrorMessage(err))
    }
  }

  return (
    <Card size="small" style={{ background: '#fafafa' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <span>
          <BellOutlined style={{ marginRight: 8, color: '#fa8c16' }} />
          <Text strong>Thông báo trên thiết bị này</Text>
        </span>
        {status === 'loading' ? (
          <Spin size="small" />
        ) : (
          <Switch
            checked={status === 'on'}
            loading={busy}
            disabled={!serverEnabled || status === 'unsupported' || status === 'needs-install' || status === 'denied'}
            checkedChildren="Bật"
            unCheckedChildren="Tắt"
            onChange={(checked) => void toggle(checked)}
            aria-label="Bật thông báo trên thiết bị này"
          />
        )}
      </div>
      <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 8 }}>
        Hiện thông báo trên màn hình khoá cả khi đang đóng app. Mỗi điện thoại/máy tính bật riêng.
      </Text>
      <PushStatusHint serverEnabled={serverEnabled} status={status} />
      {status === 'on' && (
        <Button size="small" icon={<SendOutlined />} loading={sendTest.isPending} onClick={() => void test()} style={{ marginTop: 10 }}>
          Gửi thử
        </Button>
      )}
    </Card>
  )
}

function PushStatusHint({ serverEnabled, status }: { serverEnabled: boolean; status: string }) {
  const style = { marginTop: 10 }
  if (status === 'loading') return null
  if (!serverEnabled) {
    return <Alert style={style} type="info" showIcon message="Máy chủ chưa cấu hình thông báo đẩy. Liên hệ Quản trị hệ thống." />
  }
  if (status === 'needs-install') {
    return (
      <Alert
        style={style}
        type="warning"
        showIcon
        message="iPhone/iPad chỉ nhận thông báo khi mở app từ Màn hình chính (iOS 16.4 trở lên)."
        action={
          <Button size="small" onClick={() => void requestInstall()}>
            Cách cài
          </Button>
        }
      />
    )
  }
  if (status === 'unsupported') {
    return <Alert style={style} type="info" showIcon message="Trình duyệt này không hỗ trợ. Hãy dùng Chrome, Edge hoặc Safari bản mới." />
  }
  if (status === 'denied') {
    return (
      <Alert
        style={style}
        type="warning"
        showIcon
        message="Bạn đã chặn thông báo của trang này. Mở cài đặt trang (biểu tượng cạnh thanh địa chỉ) → Thông báo → Cho phép, rồi tải lại trang."
      />
    )
  }
  return null
}
