import { CloseOutlined } from '@ant-design/icons'
import { Button, Drawer, Flex, Tabs, Typography } from 'antd'
import type { ReactNode } from 'react'
import { DetailHero, type DetailHeroProps } from '@/components/feedback/detail/DetailHero'
import { DetailStats, type DetailStat } from '@/components/feedback/detail/DetailStats'

export interface DetailTab {
  key: string
  label: ReactNode
  icon?: ReactNode
  children: ReactNode
}

export interface DetailAudit {
  createdBy?: string | null
  createdAt?: string | null
  updatedBy?: string | null
  updatedAt?: string | null
}

export interface DetailDrawerProps {
  open: boolean
  onClose: () => void
  /** Icon nhỏ cạnh tiêu đề (loại đối tượng). */
  icon?: ReactNode
  title: ReactNode
  subtitle?: ReactNode
  /** Nút phụ ở góc phải đầu trang (điện thoại: xuống dòng dưới tiêu đề). */
  headerExtra?: ReactNode
  hero?: DetailHeroProps
  /** Dải chỉ số nhanh ngay dưới hero. */
  stats?: DetailStat[]
  /** Nội dung chia tab (hiển thị trước children). */
  tabs?: DetailTab[]
  children?: ReactNode
  /** Nút thao tác ở chân (vd Chỉnh sửa). Nút Đóng luôn có sẵn. */
  actions?: ReactNode
  audit?: DetailAudit
  /** Co chiều cao theo nội dung (trang ít thông tin) thay vì phủ gần hết màn hình. */
  fit?: boolean
  /** Ngăn kéo nhập liệu: tấm nổi hẹp, tiêu đề ở giữa, nút đóng nằm trong khung (xem sheet-form.css). 'wide' = giữ bề ngang lớn (bảng phân công…). */
  form?: boolean | 'wide'
  /** Ghi chú ở chân bên trái, thay cho dòng người tạo / cập nhật (vd drawer nhập liệu). */
  footerNote?: ReactNode
  /** Chữ của nút đóng ở chân (mặc định "Đóng"; drawer nhập liệu dùng "Huỷ"). */
  closeText?: string
  /** false = bấm ra ngoài không đóng (tránh mất dữ liệu đang nhập). Mặc định true. */
  maskClosable?: boolean
  /** Gọi sau khi drawer đóng xong (hết hiệu ứng), vd để làm mới form. */
  afterClose?: () => void
}

const fmt = (by?: string | null, at?: string | null) => (by ? `${by}${at ? ` (${at})` : ''}` : (at ?? '—'))

/**
 * Ngăn kéo xem chi tiết dùng chung: trượt từ dưới lên (gần toàn màn hình, chừa thanh menu bên trái),
 * nút đóng tròn nổi ở mép trái; đầu trang có icon + tiêu đề,
 * khối hero màu thương hiệu, tab nội dung, chân có người tạo / cập nhật và nút thao tác.
 */
export function DetailDrawer(props: DetailDrawerProps) {
  const { open, onClose, icon, title, subtitle, hero, stats, tabs, children, actions, audit, footerNote, afterClose } = props
  const hasAudit = audit && (audit.createdAt || audit.updatedAt || audit.createdBy || audit.updatedBy)
  return (
    <Drawer
      open={open}
      onClose={onClose}
      placement="bottom"
      size={props.fit ? 'auto' : 'calc(100vh / var(--app-zoom) - 24px)'}
      closable={false}
      mask={{ closable: props.maskClosable ?? true }}
      afterOpenChange={(visible) => {
        if (!visible) afterClose?.()
      }}
      destroyOnHidden
      rootClassName={['detail-drawer', props.fit && 'detail-drawer--fit', props.form && 'detail-drawer--form', props.form === 'wide' && 'detail-drawer--wide'].filter(Boolean).join(' ')}
      title={
        <Flex align="center" gap={12} className="detail-drawer__head">
          {icon && <span className="detail-drawer__icon">{icon}</span>}
          <div className="detail-drawer__heading">
            <Typography.Title level={5} className="detail-drawer__title">{title}</Typography.Title>
            {subtitle && <div className="detail-drawer__subtitle">{subtitle}</div>}
          </div>
          {props.headerExtra && <div className="detail-drawer__extra">{props.headerExtra}</div>}
        </Flex>
      }
      drawerRender={(node) => (
        <>
          <button type="button" className="detail-drawer__close" aria-label="Đóng" onClick={onClose}>
            <CloseOutlined />
          </button>
          {node}
        </>
      )}
      footer={
        <Flex justify="space-between" align="center" gap={12} wrap>
          <span className="detail-drawer__audit">
            {footerNote}
            {!footerNote && hasAudit && (
              <>
                {(audit.createdBy || audit.createdAt) && <span>{audit.createdBy ? 'Tạo bởi' : 'Ngày tạo'}: {fmt(audit.createdBy, audit.createdAt)}</span>}
                {(audit.createdBy || audit.createdAt) && (audit.updatedBy || audit.updatedAt) && (
                  <span style={{ margin: '0 10px' }}>·</span>
                )}
                {(audit.updatedBy || audit.updatedAt) && (
                  <span>{audit.updatedBy ? 'Cập nhật bởi' : 'Cập nhật lần cuối'}: {fmt(audit.updatedBy, audit.updatedAt)}</span>
                )}
              </>
            )}
          </span>
          <Flex gap={8}>
            {/* Ngăn kéo nhập liệu: nút chính ở ngoài cùng bên phải */}
            {!props.form && actions}
            <Button onClick={onClose}>{props.closeText ?? 'Đóng'}</Button>
            {props.form && actions}
          </Flex>
        </Flex>
      }
    >
      <Flex vertical gap={16}>
        {hero && <DetailHero {...hero} />}
        {stats && stats.length > 0 && <DetailStats items={stats} />}
        {tabs && <Tabs className="detail-drawer__tabs" items={tabs} />}
        {children}
      </Flex>
    </Drawer>
  )
}
