import type { ReactNode } from 'react'
import { DetailStats, type DetailStat } from '@/components/feedback/detail/DetailStats'

export interface DetailChip {
  icon?: ReactNode
  label: ReactNode
}

export interface DetailHeroProps {
  /** Dòng nhỏ viết hoa phía trên, vd "Mẫu phiếu kiểm tra". */
  eyebrow?: ReactNode
  title: ReactNode
  /** Nhãn trạng thái cạnh tiêu đề. */
  status?: ReactNode
  chips?: DetailChip[]
  /** Hình tròn bên trái: icon hoặc chữ viết tắt. */
  avatar?: ReactNode
  description?: ReactNode
  /** Kiểu gọn cho bản ghi có mức rủi ro: nền trung tính, chỉ chữ mức rủi ro (`detail-fact__risk`) có màu. */
  riskLevel?: string
  /** Các số chính, nằm ngay trong khối này. */
  stats?: DetailStat[]
}

/** Khối đầu trang chi tiết: tiêu đề, trạng thái, chip thông tin nhanh và các số chính. */
export function DetailHero({ eyebrow, title, status, chips, avatar, description, riskLevel, stats }: DetailHeroProps) {
  return (
    <div className={riskLevel ? `detail-hero detail-hero--risk detail-hero--${riskLevel.toLowerCase()}` : 'detail-hero'}>
      <div className="detail-hero__main">
        {avatar && <div className="detail-hero__avatar">{avatar}</div>}
        <div className="detail-hero__body">
          {eyebrow && <div className="detail-hero__eyebrow">{eyebrow}</div>}
          <div className="detail-hero__title-row">
            <h2 className="detail-hero__title">{title}</h2>
            {status && <span className="detail-hero__status">{status}</span>}
          </div>
          {description && <div className="detail-hero__desc">{description}</div>}
          {chips && chips.length > 0 && (
            <div className="detail-hero__chips">
              {chips.map((c, i) => (
                <span key={i} className="detail-hero__chip">
                  {c.icon}
                  {c.label}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
      {stats && stats.length > 0 && <DetailStats items={stats} />}
    </div>
  )
}
