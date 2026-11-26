import { Button, ErrorBlock } from 'antd-mobile'
import { useNavigate } from 'react-router'
import type { InspectionResponse } from '@/features/inspections/inspection.types'
import { INSPECTION_KIND_LABEL, INSPECTION_MODE_LABEL } from '@/features/inspections/inspection.types'
import { formatDate } from '@/utils/format-date'
import { DUE_TONE_STYLE, dueInfo } from './taskDue'

interface Props {
  tasks?: InspectionResponse[]
  loading?: boolean
  /** Người đang đăng nhập: chỉ phiếu của chính họ mới có nút chấm; phiếu người khác hiện tên người chấm. */
  currentUserId?: number
  emptyText?: string
}

const pill = (color: string, background: string) => ({
  display: 'inline-flex',
  alignItems: 'center',
  padding: '2px 10px',
  borderRadius: 999,
  fontSize: 12,
  fontWeight: 600,
  color,
  background,
})

function TaskCard({ task, currentUserId }: { task: InspectionResponse; currentUserId?: number }) {
  const navigate = useNavigate()
  const inProgress = task.status === 'IN_PROGRESS'
  const isMine = currentUserId === undefined || task.inspectorId === currentUserId
  const due = dueInfo(task.dueDate)
  const dueStyle = DUE_TONE_STYLE[due.tone]
  const scope = task.topicNames.length > 0 ? task.topicNames.join(', ') : task.templateName

  return (
    <div
      style={{
        background: 'var(--app-surface)',
        borderRadius: 16,
        padding: 14,
        border: `1px solid ${due.tone === 'overdue' ? 'var(--app-danger-border)' : 'var(--app-border)'}`,
        boxShadow: '0 1px 3px rgba(15, 23, 42, 0.06)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'flex-start' }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--app-text)', lineHeight: 1.3 }}>{task.restaurantName}</div>
          <div style={{ fontSize: 12, color: 'var(--app-text-muted)', marginTop: 2 }}>{task.code}</div>
        </div>
        {inProgress && <span style={pill('var(--app-warning)', 'var(--app-warning-bg)')}>Đang chấm</span>}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
        <span style={pill('var(--app-info)', 'var(--app-info-bg)')}>{INSPECTION_KIND_LABEL[task.inspectionType]}</span>
        <span style={pill('var(--app-text-body)', 'var(--app-surface-sunken)')}>{INSPECTION_MODE_LABEL[task.inspectionMode]}</span>
        <span style={pill(dueStyle.color, dueStyle.background)}>
          {task.dueDate ? `Hạn ${formatDate(task.dueDate)} · ${due.label}` : due.label}
        </span>
      </div>

      {scope && (
        <div style={{ fontSize: 12, color: 'var(--app-text-secondary)', marginTop: 8, lineHeight: 1.4 }}>{scope}</div>
      )}
      {inProgress && task.totalCriteria > 0 && (
        <div style={{ fontSize: 12, color: 'var(--app-text-secondary)', marginTop: 4 }}>
          Đã chấm {task.passedCriteria + task.failedCriteria + task.naCriteria}/{task.totalCriteria} tiêu chí
        </div>
      )}

      {!isMine && (
        <div style={{ fontSize: 12, color: 'var(--app-text-secondary)', marginTop: 4 }}>
          Người chấm: <b style={{ color: 'var(--app-text)' }}>{task.inspectorName ?? '—'}</b>
        </div>
      )}

      {isMine && (
        <Button
          block
          color="primary"
          fill={inProgress ? 'solid' : 'outline'}
          style={{ marginTop: 12, height: 44, borderRadius: 999, fontWeight: 600 }}
          onClick={() => navigate(`/qc/execute/${task.id}`)}
        >
          {inProgress ? 'Tiếp tục chấm' : task.inspectionMode === 'REMOTE' ? 'Bắt đầu kiểm tra' : 'Check-in GPS & bắt đầu'}
        </Button>
      )}
    </div>
  )
}

function Section({ title, tasks, currentUserId }: { title: string; tasks: InspectionResponse[]; currentUserId?: number }) {
  if (tasks.length === 0) return null
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--app-text-secondary)', textTransform: 'uppercase', letterSpacing: 0.4 }}>
        {title} ({tasks.length})
      </div>
      {/* Điện thoại 1 cột, iPad 2 cột, PC 3 cột */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 340px), 1fr))', gap: 10 }}>
        {tasks.map((t) => (
          <TaskCard key={t.id} task={t} currentUserId={currentUserId} />
        ))}
      </div>
    </div>
  )
}

/** Danh sách việc chấm của chuyên viên: server đã sắp Đang chấm → hạn gần nhất → không có hạn. */
export function InspectionTaskList({ tasks, loading, currentUserId, emptyText }: Props) {
  if (tasks && tasks.length > 0) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <Section title="Đang chấm" currentUserId={currentUserId} tasks={tasks.filter((t) => t.status === 'IN_PROGRESS')} />
        <Section title="Cần làm" currentUserId={currentUserId} tasks={tasks.filter((t) => t.status !== 'IN_PROGRESS')} />
      </div>
    )
  }

  if (!loading) {
    return (
      <ErrorBlock
        status="empty"
        style={{ '--image-height': '80px' }}
        title={emptyText ?? 'Chưa có việc chấm'}
        description="Kéo xuống để làm mới danh sách"
      />
    )
  }

  return null
}
