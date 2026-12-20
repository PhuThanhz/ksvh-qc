import { formatDecimal } from '@/utils/format-number'
import {
  AlertOutlined,
  CalendarOutlined,
  CheckCircleOutlined,
  CheckSquareOutlined,
} from '@ant-design/icons'
import type { ReactNode } from 'react'
import type { QcTabKey } from '@/app/router/MobileShell'

export interface QcOverviewKpis {
  activeTotal: number
  inProgress: number
  assigned: number
  avgScore: number | null
  scoredCount: number
  monthTotal: number
  doneMonth: number
  urgentCount: number
  pendingVerify: number
  openCount: number
  remediatingCount: number
  pendingReviewCount: number
}

interface KpiItem {
  label: string
  value: string | number
  sub: string
  tab: QcTabKey
  icon: ReactNode
}

interface Props {
  kpis: QcOverviewKpis
  /** Cửa hàng trưởng không chấm phiếu: ô đầu hiện lỗi cần họ phản hồi. */
  storeView?: boolean
  onSwitchTab: (tab: QcTabKey) => void
}

export function QcOverviewKpiGrid({ kpis, storeView = false, onSwitchTab }: Props) {
  const items: KpiItem[] = [
    storeView
      ? {
          label: 'Cần phản hồi',
          value: kpis.openCount,
          sub: `${kpis.remediatingCount} cần khắc phục`,
          tab: 'findings',
          icon: <CheckSquareOutlined />,
        }
      : {
          label: 'Phiếu cần chấm',
          value: kpis.activeTotal,
          sub: `${kpis.inProgress} đang chấm · ${kpis.assigned} chờ`,
          tab: 'tasks',
          icon: <CheckSquareOutlined />,
        },
    {
      label: 'Tuân thủ',
      value: kpis.avgScore != null ? `${formatDecimal(kpis.avgScore)}%` : '—',
      sub: `Trung bình ${kpis.scoredCount} biên bản`,
      tab: 'tasks',
      icon: <CheckCircleOutlined />,
    },
    {
      label: 'Lịch tháng này',
      value: kpis.monthTotal,
      sub: `Đã xong ${kpis.doneMonth}/${kpis.monthTotal} lượt`,
      tab: 'schedule',
      icon: <CalendarOutlined />,
    },
    {
      label: 'Vi phạm',
      value: kpis.urgentCount,
      sub: `${kpis.pendingVerify} chờ nghiệm thu`,
      tab: 'findings',
      icon: <AlertOutlined />,
    },
  ]

  return (
    <div className="qc-kpi-grid">
      {items.map((item) => (
        <button key={item.label} type="button" className="qc-kpi-card" onClick={() => onSwitchTab(item.tab)}>
          <span className="qc-kpi-card__label">
            {item.icon}
            {item.label}
          </span>
          <span className="qc-kpi-card__value">{item.value}</span>
          <span className="qc-kpi-card__sub">{item.sub}</span>
        </button>
      ))}
    </div>
  )
}
