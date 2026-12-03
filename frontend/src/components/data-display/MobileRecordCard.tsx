import type { ReactNode } from 'react'

export interface MobileRecordMetaItem {
  label: string
  value: ReactNode
  /** Kéo dài hết 2 cột khi giá trị dài (địa chỉ, mô tả, lý do...). */
  fullWidth?: boolean
}

export interface MobileRecordCardProps {
  /** Mã bản ghi / huy hiệu góc trên trái. */
  code?: ReactNode
  /** Nhãn trạng thái góc trên phải. */
  status?: ReactNode
  /** Tiêu đề chính của bản ghi. */
  title: ReactNode
  /** Dòng phụ bên dưới tiêu đề. */
  subtitle?: ReactNode
  /** Lưới thông số 2 cột (nhãn + giá trị). */
  meta?: MobileRecordMetaItem[]
  /** Hàng nút thao tác ở đáy thẻ. */
  actions?: ReactNode
  /** Chạm vào thẻ để xem chi tiết. */
  onClick?: () => void
}

/**
 * Thẻ hiển thị 1 bản ghi chuẩn trên điện thoại (< 768px).
 * Dùng chung cho mọi danh sách /admin để đồng bộ bố cục, typography và vùng chạm.
 */
export function MobileRecordCard({
  code,
  status,
  title,
  subtitle,
  meta,
  actions,
  onClick,
}: MobileRecordCardProps) {
  return (
    <article
      className={onClick ? 'mobile-record-card mobile-record-card--clickable' : 'mobile-record-card'}
      onClick={onClick}
    >
      {(code || status) && (
        <div className="mobile-record-card__header">
          <div>{code}</div>
          <div>{status}</div>
        </div>
      )}

      <div>
        <div className="mobile-record-card__title">{title}</div>
        {subtitle && <div className="mobile-record-card__sub">{subtitle}</div>}
      </div>

      {meta && meta.length > 0 && (
        <div className="mobile-record-card__meta">
          {meta.map((item) => (
            <div
              key={item.label}
              className={
                item.fullWidth
                  ? 'mobile-record-card__meta-item mobile-record-card__meta-item--full'
                  : 'mobile-record-card__meta-item'
              }
            >
              <span className="mobile-record-card__meta-label">{item.label}</span>
              <span className="mobile-record-card__meta-value">{item.value}</span>
            </div>
          ))}
        </div>
      )}

      {actions && (
        <div
          className="mobile-record-card__footer"
          onClick={(e) => {
            e.stopPropagation()
          }}
        >
          {actions}
        </div>
      )}
    </article>
  )
}
