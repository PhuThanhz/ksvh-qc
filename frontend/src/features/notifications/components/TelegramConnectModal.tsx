import { Button, QRCode, Spin } from 'antd'
import { SheetModal } from '@/components/feedback/SheetModal'
import type { TelegramLinkResponse } from '@/features/notifications/notification.types'
import { formatDateTime } from '@/utils/format-date'

interface Props {
  open: boolean
  name: string
  /** Chưa có link: đang tạo mã, hoặc mã đã hết hạn. */
  link?: TelegramLinkResponse
  creating: boolean
  onRenew: () => void
  onClose: () => void
}

/** Hộp kết nối nhóm Telegram: quét mã hoặc mở Telegram trên máy này, tự đóng khi nhóm đã kết nối. */
export function TelegramConnectModal({ open, name, link, creating, onRenew, onClose }: Props) {
  return (
    <SheetModal open={open} width={460} title={`Kết nối ${name}`} onCancel={onClose} footer={null}>
      <div className="tg-connect">
        {link ? (
          <>
            <QRCode value={link.url} size={188} type="svg" bordered={false} className="tg-connect__qr" />
            <ol className="tg-connect__steps">
              <li>Quét mã bằng camera điện thoại, hoặc bấm nút bên dưới.</li>
              <li>Chọn đúng nhóm "{name}" trong Telegram.</li>
              <li>Xác nhận thêm bot vào nhóm.</li>
            </ol>
            <Button type="primary" block size="large" href={link.url} target="_blank" rel="noopener noreferrer">
              Mở Telegram trên máy này
            </Button>
            <p className="tg-connect__waiting" role="status">
              <Spin size="small" /> Đang chờ kết nối · mã hết hạn lúc {formatDateTime(link.expiresAt).split(' ').at(-1)}
            </p>
          </>
        ) : creating ? (
          <div className="tg-connect__empty"><Spin /> <p>Đang tạo mã kết nối…</p></div>
        ) : (
          <div className="tg-connect__empty">
            <strong>Mã đã hết hạn</strong>
            <p>Tạo mã mới để tiếp tục kết nối nhóm.</p>
            <Button type="primary" size="large" onClick={onRenew}>Tạo mã mới</Button>
          </div>
        )}
      </div>
    </SheetModal>
  )
}
