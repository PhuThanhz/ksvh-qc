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
  pendingReviewCount: number
}

interface KpiItem {
  label: string
  value: string | number
  sub: string
  tab: QcTabKey
  icon: ReactNode
  iconColor: string
}

interface Props {
  kpis: QcOverviewKpis
  onSwitchTab: (tab: QcTabKey) => void
}

export function QcOverviewKpiGrid({ kpis, onSwitchTab }: Props) {
  const items: KpiItem[] = [
    {
      label: 'Phiếu cần chấm',
      value: kpis.activeTotal,
      sub: `${kpis.inProgress} đang chấm · ${kpis.assigned} chờ`,
      tab: 'tasks',
      icon: <CheckSquareOutlined />,
      iconColor: '#0b4fd8',
    },
    {
      label: 'Tuân thủ',
      value: kpis.avgScore != null ? `${kpis.avgScore.toFixed(1)}%` : '—',
      sub: `Trung bình ${kpis.scoredCount} biên bản`,
      tab: 'tasks',
      icon: <CheckCircleOutlined />,
      iconColor: '#059669',
    },
    {
      label: 'Lịch tháng này',
      value: kpis.monthTotal,
      sub: `Đã xong ${kpis.doneMonth}/${kpis.monthTotal} lượt`,
      tab: 'schedule',
      icon: <CalendarOutlined />,
      iconColor: '#4f46e5',
    },
    {
      label: 'Vi phạm',
      value: kpis.urgentCount,
      sub: `${kpis.pendingVerify} chờ nghiệm thu`,
      tab: 'findings',
      icon: <AlertOutlined />,
      iconColor: '#dc2626',
    },
  ]

  return (
    <div className="qc-kpi-grid">
      {items.map((item) => (
        <button key={item.label} type="button" className="qc-kpi-card" onClick={() => onSwitchTab(item.tab)}>
          <span className="qc-kpi-card__label" style={{ color: item.iconColor }}>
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
