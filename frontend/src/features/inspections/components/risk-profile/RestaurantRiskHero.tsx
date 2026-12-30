import { DatePicker, Select } from 'antd'
import dayjs from 'dayjs'
import { RestaurantLogo } from '@/features/inspections/components/mobile/RestaurantLogo'
import type { RestaurantRiskProfileResponse } from '@/features/inspections/risk-profile.types'
import { matchesSearch } from '@/utils/search-text'

export interface RestaurantRiskHeroProps {
  data?: RestaurantRiskProfileResponse | null
  restaurants: { id: number; name: string; code: string }[]
  restaurantId?: number
  asOfDate?: string
  escalatedCount: number
  nearCount: number
  occurrenceCount: number
  onRestaurantChange: (id: number) => void
  onDateChange: (date?: string) => void
}

function verdict(escalated: number, near: number): string {
  if (escalated > 0) return `${escalated} tiêu chí đang bị nâng mức${near > 0 ? `, ${near} tiêu chí sắp bị nâng` : ''}`
  if (near > 0) return `${near} tiêu chí sắp bị nâng mức`
  return 'Chưa có tiêu chí nào bị nâng mức'
}

/** Đầu hồ sơ: nhà hàng nào, ai phụ trách và tình hình chung bằng một câu. */
export function RestaurantRiskHero(props: RestaurantRiskHeroProps) {
  const { data, restaurants, restaurantId, asOfDate, escalatedCount, nearCount, occurrenceCount, onRestaurantChange, onDateChange } = props
  const name = restaurants.find((r) => r.id === restaurantId)?.name ?? data?.restaurantName ?? ''

  return (
    <section className="risk-hero">
      <div className="risk-hero__top">
        {name && <RestaurantLogo name={name} />}
        <div className="risk-hero__who">
          <Select
            aria-label="Nhà hàng"
            placeholder="Chọn nhà hàng"
            showSearch
            size="large"
            value={restaurantId}
            onChange={onRestaurantChange}
            className="risk-hero__restaurant"
            filterOption={(input, opt) => matchesSearch(String(opt?.search ?? ''), input)}
            options={restaurants.map((r) => ({ value: r.id, label: r.name, search: `${r.name} ${r.code}` }))}
          />
          {data && (
            <p>{data.restaurantCode} · Cửa hàng trưởng: {data.storeManagerName || 'chưa gán'}</p>
          )}
        </div>
        <DatePicker
          aria-label="Xem tại ngày"
          size="large"
          value={asOfDate ? dayjs(asOfDate) : null}
          placeholder="Tính đến hôm nay"
          format="DD/MM/YYYY"
          onChange={(d) => onDateChange(d ? d.format('YYYY-MM-DD') : undefined)}
          className="risk-hero__date"
        />
      </div>
      {data && (
        <div className="risk-hero__verdict">
          <h2>{verdict(escalatedCount, nearCount)}</h2>
          <p>
            {occurrenceCount > 0 ? `${occurrenceCount} lần lỗi trong ${data.periodMonths} tháng qua. ` : `Không có lỗi trong ${data.periodMonths} tháng qua. `}
            {data.totalActiveFindings > 0 ? <strong>Còn {data.totalActiveFindings} lỗi chưa xử lý xong.</strong> : 'Không còn lỗi nào chờ xử lý.'}
          </p>
        </div>
      )}
    </section>
  )
}
