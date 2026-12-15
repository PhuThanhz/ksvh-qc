import { Alert, App, Button, Spin, Switch } from 'antd'
import { FormSection } from '@/components/data-entry/FormSection'
import { usePushNotifications } from '@/features/notifications/hooks/usePushNotifications'
import { getErrorMessage } from '@/lib/http'
import { requestInstall } from '@/lib/pwa/pwa'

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
    <FormSection
      title="Thiết bị này"
      hint="Hiện trên màn hình khoá cả khi đã đóng app. Mỗi điện thoại, máy tính bật riêng."
      extra={
        status === 'on' && (
          <Button type="link" size="small" loading={sendTest.isPending} onClick={() => void test()}>
            Gửi thử
          </Button>
        )
      }
    >
      <div className="sheet-row">
        <span className="sheet-row__text">Hiện thông báo</span>
        {status === 'loading' ? (
          <Spin size="small" />
        ) : (
          <Switch
            checked={status === 'on'}
            loading={busy}
            disabled={!serverEnabled || status === 'unsupported' || status === 'needs-install' || status === 'denied'}
            onChange={(checked) => void toggle(checked)}
            aria-label="Bật thông báo trên thiết bị này"
          />
        )}
      </div>
      <PushStatusHint serverEnabled={serverEnabled} status={status} />
    </FormSection>
  )
}

function PushStatusHint({ serverEnabled, status }: { serverEnabled: boolean; status: string }) {
  const style = { margin: '0 12px 12px' }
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
