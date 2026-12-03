import { Button, Card, ErrorBlock, Tag } from 'antd-mobile'
import { useNavigate } from 'react-router'
import type { InspectionResponse } from '@/features/inspections/inspection.types'
import { INSPECTION_KIND_LABEL, INSPECTION_MODE_LABEL } from '@/features/inspections/inspection.types'
import { formatDate } from '@/utils/format-date'

interface Props {
  tasks?: InspectionResponse[]
  loading?: boolean
}

export function InspectionTaskList({ tasks, loading }: Props) {
  const navigate = useNavigate()

  if (tasks && tasks.length > 0) {
    return (
      <div className="qc-card-grid">
        {tasks.map((t) => (
          <Card key={t.id} className="qc-task-card">
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <span style={{ fontWeight: 600, fontSize: 15 }}>{t.code}</span>
                <Tag color={t.status === 'IN_PROGRESS' ? 'warning' : 'primary'}>
                  {t.status === 'IN_PROGRESS' ? 'Đang chấm' : 'Được giao'}
                </Tag>
              </div>
              <div style={{ fontSize: 14.5, fontWeight: 600, color: 'var(--app-text)' }}>{t.restaurantName}</div>
              <div style={{ fontSize: 12.5, color: 'var(--app-text-secondary)', marginTop: 4, lineHeight: 1.45 }}>
                {INSPECTION_KIND_LABEL[t.inspectionType]} · {INSPECTION_MODE_LABEL[t.inspectionMode]}
                {t.topicNames.length > 0 ? ` · ${t.topicNames.join(', ')}` : t.templateName ? ` · ${t.templateName}` : ''}
              </div>
              <div style={{ fontSize: 12, color: 'var(--app-text-secondary)', marginTop: 4 }}>
                Ngày tạo: {formatDate(t.createdAt)}
              </div>
            </div>
            <Button
              block
              color={t.status === 'IN_PROGRESS' ? 'warning' : 'primary'}
              size="middle"
              style={{ marginTop: 14, borderRadius: 8 }}
              onClick={() => navigate(`/qc/execute/${t.id}`)}
            >
              {t.status === 'IN_PROGRESS' ? 'Tiếp tục chấm điểm' : 'Bắt đầu kiểm tra (GPS)'}
            </Button>
          </Card>
        ))}
      </div>
    )
  }

  if (!loading) {
    return (
      <ErrorBlock
        status="empty"
        style={{ '--image-height': '80px' }}
        title="Chưa có việc chấm"
        description="Kéo xuống để làm mới danh sách"
      />
    )
  }

  return null
}
