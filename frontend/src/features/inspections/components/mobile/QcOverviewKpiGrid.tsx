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
  iconBg: string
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
      sub: `${kpis.inProgress} đang chấm · ${kpis.assigned} chờ check-in`,
      tab: 'tasks',
      icon: <CheckSquareOutlined />,
      iconBg: '#eff6ff',
      iconColor: '#0b4fd8',
    },
    {
      label: 'Tỷ lệ tuân thủ TB',
      value: kpis.avgScore != null ? `${kpis.avgScore.toFixed(1)}%` : '—',
      sub: `Trên ${kpis.scoredCount} biên bản đã chấm điểm`,
      tab: 'tasks',
      icon: <CheckCircleOutlined />,
      iconBg: '#ecfdf5',
      iconColor: '#059669',
    },
    {
      label: 'Lịch công tác tháng',
      value: kpis.monthTotal,
      sub: `Đã hoàn tất ${kpis.doneMonth}/${kpis.monthTotal} lượt`,
      tab: 'schedule',
      icon: <CalendarOutlined />,
      iconBg: '#eef2ff',
      iconColor: '#4f46e5',
    },
    {
      label: 'Vi phạm & Nghiệm thu',
      value: kpis.urgentCount,
      sub: `${kpis.pendingVerify} chờ nghiệm thu · ${kpis.pendingReviewCount} thẩm định`,
      tab: 'findings',
      icon: <AlertOutlined />,
      iconBg: '#fef2f2',
      iconColor: '#dc2626',
    },
  ]

  return (
    <div className="qc-kpi-grid">
      {items.map((item) => (
        <div key={item.label} className="qc-kpi-card" onClick={() => onSwitchTab(item.tab)}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12.5, fontWeight: 600, color: '#475569' }}>{item.label}</span>
            <span
              style={{
                width: 30,
                height: 30,
                borderRadius: 8,
                background: item.iconBg,
                color: item.iconColor,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {item.icon}
            </span>
          </div>
          <div style={{ fontSize: 25, fontWeight: 800, color: '#0f172a', marginTop: 4 }}>{item.value}</div>
          <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>{item.sub}</div>
        </div>
      ))}
    </div>
  )
}
