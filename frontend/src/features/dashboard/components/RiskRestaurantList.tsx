import { RightOutlined } from '@ant-design/icons'
import { ChartCard } from '@/components/charts'
import { formatNumber } from '@/features/dashboard/components/chart-utils'
import type { RestaurantRisk } from '@/types/api.generated'

interface Props {
  data?: readonly RestaurantRisk[]
  loading: boolean
  onSelect: (restaurant: RestaurantRisk) => void
}

/** Nhà hàng cần ưu tiên: xếp theo tổng điểm rủi ro của lỗi đang mở, bấm cả dòng để xem lỗi. */
export function RiskRestaurantList({ data, loading, onSelect }: Props) {
  const rows = data ?? []
  const max = Math.max(1, ...rows.map((r) => r.riskScore))
  return (
    <ChartCard
      title="Nhà hàng cần ưu tiên"
      subtitle="Hiện tại · xếp theo tổng điểm rủi ro của lỗi đang mở"
      loading={loading}
      empty={rows.length === 0}
      emptyText="Không có lỗi nào đang mở"
      height={280}
    >
      <div>
        {rows.map((r, i) => (
          <button key={r.id} type="button" className="risk-row" onClick={() => onSelect(r)}>
            <span className="risk-row__rank">{i + 1}</span>
            <span className="risk-row__main">
              <span className="risk-row__name">{r.name}</span>
              <span className="risk-row__track" aria-hidden="true">
                <span className="risk-row__bar" style={{ width: `${(r.riskScore / max) * 100}%` }} />
              </span>
            </span>
            <span className="risk-row__facts">
              <b>{formatNumber(r.riskScore)} điểm</b>
              <span>{formatNumber(r.openFindings)} lỗi đang mở</span>
            </span>
            <RightOutlined className="risk-row__chevron" aria-hidden="true" />
          </button>
        ))}
      </div>
    </ChartCard>
  )
}
