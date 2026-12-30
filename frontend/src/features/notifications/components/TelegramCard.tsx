import { App, Button, QRCode, Spin } from 'antd'
import { useEffect, useRef } from 'react'
import { FormSection } from '@/components/data-entry/FormSection'
import { useTelegram } from '@/features/notifications/hooks/useTelegram'
import { getErrorMessage } from '@/lib/http'

/** Mục "Telegram": kết nối bằng cách mở bot và bấm Start, không phải nhập gì. */
export function TelegramCard() {
  const { message } = App.useApp()
  const { status, isLoading, isError, link, createLink, cancel, unlink, sendTest } = useTelegram()
  const connected = status?.connected ?? false
  const wasWaiting = useRef(false)

  useEffect(() => {
    if (connected && wasWaiting.current) message.success('Đã kết nối Telegram')
    wasWaiting.current = Boolean(link) && !connected
  }, [connected, link, message])

  const run = async (action: () => Promise<unknown>, done?: string) => {
    try {
      await action()
      if (done) message.success(done)
    } catch (err) {
      message.error(getErrorMessage(err))
    }
  }

  const waiting = Boolean(link) && !connected
  return (
    <FormSection
      title="Telegram"
      hint={connected ? 'Nhắn /stop cho bot cũng ngừng nhận.' : 'Nhận việc mới, nhắc hạn và lỗi cần khắc phục ngay trong Telegram.'}
      extra={
        connected && status?.available && (
          <Button type="link" size="small" loading={sendTest.isPending} onClick={() => void run(sendTest.mutateAsync, 'Đã gửi thử, mở Telegram để xem')}>
            Gửi thử
          </Button>
        )
      }
    >
      <div className="sheet-row">
        <span className="sheet-row__text">
          {connected ? (status?.displayName ?? 'Đã kết nối') : 'Nhận qua Telegram'}
          {connected && status?.displayName && <small>Đã kết nối</small>}
          {!isLoading && !connected && !status?.available && (
            <small>{isError ? 'Chưa tải được trạng thái, hãy mở lại mục này' : 'Quản trị chưa bật kênh này'}</small>
          )}
        </span>
        {isLoading ? (
          <Spin size="small" />
        ) : connected ? (
          <Button type="text" size="small" className="sheet-action sheet-action--danger" loading={unlink.isPending} onClick={() => void run(unlink.mutateAsync, 'Đã ngắt kết nối Telegram')}>
            Ngắt kết nối
          </Button>
        ) : waiting ? (
          <Button type="text" size="small" className="sheet-action" onClick={cancel}>Huỷ</Button>
        ) : (
          <Button type="text" size="small" className="sheet-action" disabled={!status?.available} loading={createLink.isPending} onClick={() => void run(createLink.mutateAsync)}>
            Kết nối
          </Button>
        )}
      </div>
      {waiting && link && (
        <div className="telegram-connect">
          <QRCode className="telegram-connect__qr" value={link.url} size={148} bordered={false} />
          <div className="telegram-connect__body">
            <p className="telegram-connect__text">
              <span className="telegram-connect__scan">Quét mã bằng điện thoại, hoặc mở Telegram trên máy này. </span>
              Trong Telegram, bấm <b>Start</b>.
            </p>
            <Button type="primary" href={link.url} target="_blank" rel="noopener noreferrer">Mở Telegram</Button>
            <span className="telegram-connect__wait" role="status"><Spin size="small" /> Đang chờ kết nối</span>
          </div>
        </div>
      )}
    </FormSection>
  )
}
