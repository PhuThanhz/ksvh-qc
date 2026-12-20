import { FieldTimeOutlined, HistoryOutlined, SafetyCertificateOutlined, SlidersOutlined } from '@ant-design/icons'
import { Button, Flex } from 'antd'
import { useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import { PageContainer } from '@/components/layout/PageContainer'
import { ViewTabs } from '@/components/layout/ViewTabs'
import { EscalationCard } from '@/features/criteria/components/EscalationCard'
import { FrequencyCard } from '@/features/criteria/components/FrequencyCard'
import { RiskLevelExcelActions } from '@/features/criteria/components/RiskLevelExcelActions'
import { RiskLevelSection } from '@/features/criteria/components/RiskLevelSection'
import { PERMISSIONS, ProtectedAction } from '@/permissions'

export type RiskConfigTab = 'levels' | 'frequency' | 'escalation'

const TAB_PARAM = 'tab'
const TABS: { key: RiskConfigTab; label: string; addLabel: string; icon: ReactNode }[] = [
  {
    key: 'levels',
    label: 'Thang phân loại (M1–M4)',
    addLabel: 'Cập nhật thang phân loại',
    icon: <SafetyCertificateOutlined />,
  },
  {
    key: 'frequency',
    label: 'Kỳ đếm tần suất',
    addLabel: 'Thêm phiên bản kỳ đếm',
    icon: <FieldTimeOutlined />,
  },
  {
    key: 'escalation',
    label: 'Quy tắc nâng / hạ mức',
    addLabel: 'Thêm phiên bản quy tắc',
    icon: <SlidersOutlined />,
  },
]

/** Danh mục 7–9: Thang phân loại rủi ro (M1–M4), kỳ đếm tần suất và quy tắc nâng / hạ mức. */
export function RiskRulesPage({ defaultTab = 'frequency' }: { defaultTab?: RiskConfigTab }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const [createOpen, setCreateOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const fallback = TABS.find((t) => t.key === defaultTab) ?? TABS[0]!
  const active = TABS.find((t) => t.key === searchParams.get(TAB_PARAM)) ?? fallback

  return (
    <PageContainer
      title="Cấu hình rủi ro"
      headerExtra={
        // Tab khác không dùng các nút này nhưng vẫn giữ chỗ, để tiêu đề và thanh tab đứng yên
        (
          <Flex gap={8} align="center" inert={active.key !== 'levels'} style={active.key === 'levels' ? undefined : { visibility: 'hidden' }}>
            <Button icon={<HistoryOutlined />} onClick={() => setHistoryOpen(true)}>
              Lịch sử
            </Button>
            <RiskLevelExcelActions />
          </Flex>
        )
      }
      extra={
        <ProtectedAction access={PERMISSIONS.CRITERIA.MANAGE}>
          <Button type="primary" onClick={() => setCreateOpen(true)}>
            {active.addLabel}
          </Button>
        </ProtectedAction>
      }
    >
      <Flex vertical gap={16}>
        <ViewTabs
          items={TABS.map((t) => ({ key: t.key, label: t.label, icon: t.icon }))}
          activeKey={active.key}
          onChange={(key) => {
            setCreateOpen(false)
            setHistoryOpen(false)
            setSearchParams({ [TAB_PARAM]: key }, { replace: true })
          }}
        />

        {active.key === 'levels' ? (
          <RiskLevelSection
            createOpen={createOpen}
            onCreateClose={() => setCreateOpen(false)}
            historyOpen={historyOpen}
            onHistoryClose={() => setHistoryOpen(false)}
          />
        ) : active.key === 'frequency' ? (
          <FrequencyCard
            createOpen={createOpen}
            onCreateClose={() => setCreateOpen(false)}
          />
        ) : (
          <EscalationCard
            createOpen={createOpen}
            onCreateClose={() => setCreateOpen(false)}
          />
        )}
      </Flex>
    </PageContainer>
  )
}
