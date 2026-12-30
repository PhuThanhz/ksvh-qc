import {
  CheckCircleOutlined,
  FieldTimeOutlined,
  SafetyCertificateOutlined,
  SlidersOutlined,
} from '@ant-design/icons'
import { useNavigate } from 'react-router'
import { KpiBand, KpiItem } from '@/components/data-display/KpiBand'
import { ROUTES } from '@/constants/routes'
import type { EscalationRule, FrequencyConfig } from '@/features/criteria/criteria.types'
import { formatDate } from '@/utils/format-date'

export interface RiskFormulaBannerProps {
  currentFrequency?: FrequencyConfig
  currentEscalation?: EscalationRule
  loading?: boolean
}

/** Bảng chỉ số cấu hình rủi ro đang áp dụng trên toàn hệ thống. */
export function RiskFormulaBanner({
  currentFrequency,
  currentEscalation,
  loading,
}: RiskFormulaBannerProps) {
  const navigate = useNavigate()

  return (
    <KpiBand>
      <KpiItem
        label="Kỳ đếm lỗi"
        value={currentFrequency ? `${currentFrequency.periodMonths}` : '6'}
        unit="tháng"
        icon={<FieldTimeOutlined />}
        tone="blue"
        loading={loading}
        footnote={
          currentFrequency
            ? `Áp dụng từ ${formatDate(currentFrequency.effectiveFrom)}`
            : 'Mặc định'
        }
      />
      <KpiItem
        label="Nâng mức khi lặp lại"
        value={
          currentEscalation
            ? `${currentEscalation.thresholdCount} lần`
            : 'Không nâng'
        }
        unit={currentEscalation ? `thì +${currentEscalation.stepIncrease} mức` : undefined}
        icon={<SlidersOutlined />}
        tone={currentEscalation ? 'warning' : 'neutral'}
        loading={loading}
        footnote={
          currentEscalation
            ? `Áp dụng từ ${formatDate(currentEscalation.effectiveFrom)}`
            : 'Giữ mức gốc'
        }
      />
      <KpiItem
        label="Về mức gốc sau"
        value={currentEscalation ? `${currentEscalation.resetPeriodMonths}` : '—'}
        unit={currentEscalation ? 'tháng' : undefined}
        icon={<CheckCircleOutlined />}
        tone="good"
        loading={loading}
        footnote="Liền nhau không lỗi"
      />
      <KpiItem
        label="Điểm rủi ro"
        value="Mức × Số lần"
        icon={<SafetyCertificateOutlined />}
        tone="neutral"
        footnote="Xem bảng mức M1–M4"
        onClick={() => navigate(ROUTES.admin.riskLevels)}
      />
    </KpiBand>
  )
}
