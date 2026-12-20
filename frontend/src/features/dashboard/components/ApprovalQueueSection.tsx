import { CheckCircleOutlined, RightOutlined } from '@ant-design/icons'
import { Button, Card, Col, Empty, Flex, Row } from 'antd'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { RiskLevelTag } from '@/components/data-display/RiskLevelTag'
import { ROUTES } from '@/constants/routes'
import { useApprovalQueue } from '@/features/dashboard/hooks/useDashboard'
import { PERMISSIONS, usePermission } from '@/permissions'
import { formatDate } from '@/utils/format-date'

const MAX_ROWS = 3

interface QueueRow {
  id: number
  tag?: ReactNode
  title: string
  note: string
}

interface QueueCardProps {
  title: string
  rows: readonly QueueRow[]
  loading: boolean
  emptyText: string
  actionLabel: string
  onOpen: () => void
  onOpenRow: (id: number) => void
}

/** Một hàng chờ: tiêu đề kèm số việc, tối đa 3 dòng mới nhất ngăn bằng kẻ mảnh, mỗi dòng một nút xử lý. */
function QueueCard({ title, rows, loading, emptyText, actionLabel, onOpen, onOpenRow }: QueueCardProps) {
  return (
    <Card loading={loading} style={{ height: '100%' }} styles={{ body: { padding: '20px 22px 10px' } }}>
      <Flex align="center" justify="space-between" gap={12} style={{ marginBottom: 6 }}>
        <span className="queue-card__title">
          {title} <span className="queue-card__count">{rows.length}</span>
        </span>
        <button type="button" className="count-link" onClick={onOpen}>
          Tất cả
          <RightOutlined />
        </button>
      </Flex>
      {rows.length === 0 ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={emptyText} />
      ) : (
        rows.slice(0, MAX_ROWS).map((r) => (
          <div key={r.id} className="queue-row">
            {r.tag}
            <div className="queue-row__main">
              <div className="queue-row__title" title={r.title}>{r.title}</div>
              <div className="queue-row__note" title={r.note}>{r.note}</div>
            </div>
            <Button shape="round" onClick={() => onOpenRow(r.id)}>{actionLabel}</Button>
          </div>
        ))
      )}
    </Card>
  )
}

/** Việc chờ người quản lý xử lý: kế hoạch chờ duyệt và khiếu nại cần họp kết luận (theo quyền). */
export function ApprovalQueueSection() {
  const navigate = useNavigate()
  const { can } = usePermission()
  const canApprovePlan = can(PERMISSIONS.PLAN.APPROVE)
  const canConcludeAppeal = can(PERMISSIONS.FINDING.CONCLUDE_APPEAL)
  const isManager = canApprovePlan || canConcludeAppeal
  const { data, isLoading } = useApprovalQueue(isManager)

  if (!isManager) return null

  const pendingPlans = data?.pendingPlans ?? []
  const appealMeetings = data?.appealMeetings ?? []

  if (!isLoading && pendingPlans.length + appealMeetings.length === 0) {
    return (
      <Card styles={{ body: { padding: '18px 22px' } }}>
        <Flex align="center" gap={10}>
          <CheckCircleOutlined style={{ color: 'var(--app-success)', fontSize: 18 }} />
          <span style={{ flex: 1 }}>Không có việc chờ duyệt. Mọi kế hoạch và khiếu nại đã được xử lý.</span>
          <button type="button" className="count-link" onClick={() => navigate(ROUTES.admin.plans)}>
            Xem kế hoạch
            <RightOutlined />
          </button>
        </Flex>
      </Card>
    )
  }

  return (
    <Row gutter={[16, 16]}>
      {canApprovePlan && (
        <Col xs={24} lg={12}>
          <QueueCard
            title="Kế hoạch chờ duyệt"
            loading={isLoading}
            emptyText="Không có kế hoạch chờ duyệt"
            actionLabel="Duyệt"
            onOpen={() => navigate(`${ROUTES.admin.plans}?view=PENDING`)}
            onOpenRow={(id) => navigate(`${ROUTES.admin.plans}?plan=${id}`)}
            rows={pendingPlans.map((p) => ({
              id: p.id,
              title: p.title,
              note: `${p.planCode} · Hạn ${formatDate(p.endDate)} · ${p.restaurantCount} nhà hàng`,
            }))}
          />
        </Col>
      )}
      {canConcludeAppeal && (
        <Col xs={24} lg={12}>
          <QueueCard
            title="Họp kết luận khiếu nại"
            loading={isLoading}
            emptyText="Không có khiếu nại cần họp chốt"
            actionLabel="Kết luận"
            onOpen={() => navigate(`${ROUTES.admin.findings}?status=APPEAL_MEETING`)}
            onOpenRow={(id) => navigate(`${ROUTES.admin.findings}?status=APPEAL_MEETING&finding=${id}`)}
            rows={appealMeetings.map((f) => ({
              id: f.id,
              tag: <RiskLevelTag code={f.riskLevelCode} />,
              title: f.restaurantName,
              note: `#${f.id} · ${f.appealReason || 'Chờ kết luận sau họp'}`,
            }))}
          />
        </Col>
      )}
    </Row>
  )
}
