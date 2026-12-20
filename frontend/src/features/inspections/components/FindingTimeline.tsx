import {
  AuditOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  CloseCircleOutlined,
  ExclamationCircleOutlined,
  FileDoneOutlined,
  FormOutlined,
  RollbackOutlined,
} from '@ant-design/icons'
import { Empty } from 'antd'
import type { ReactNode } from 'react'
import { UserAvatar } from '@/components/data-display/UserAvatar'
import { FINDING_EVENT_ACTION_META } from '@/features/inspections/constants/status'
import type { FindingEventAction, FindingEventResponse } from '@/features/inspections/finding.types'
import { formatDateTime } from '@/utils/format-date'

const ACTION_ICONS: Record<FindingEventAction, ReactNode> = {
  CREATED: <ExclamationCircleOutlined />,
  CONFIRMED: <CheckCircleOutlined />,
  APPEALED: <RollbackOutlined />,
  APPEAL_REVIEWERS_ADDED: <AuditOutlined />,
  APPEAL_REVIEWED: <AuditOutlined />,
  APPEAL_MEETING: <AuditOutlined />,
  APPEAL_UPHELD: <AuditOutlined />,
  APPEAL_DISMISSED: <CheckCircleOutlined />,
  REMEDIATION_PLANNED: <FormOutlined />,
  REMEDIATION_SUBMITTED: <FileDoneOutlined />,
  VERIFY_PASSED: <CheckCircleOutlined />,
  VERIFY_FAILED: <CloseCircleOutlined />,
  OVERDUE: <ClockCircleOutlined />,
}

/** Nhật ký xử lý lỗi: mỗi bước một dòng, đường nối dọc như theo dõi đơn hàng; màu chỉ dùng cho bước đáng chú ý. */
export function FindingTimeline({ history }: { history?: FindingEventResponse[] }) {
  if (!history || history.length === 0) {
    return <Empty description="Chưa có lịch sử thao tác" image={Empty.PRESENTED_IMAGE_SIMPLE} />
  }

  return (
    <ol className="event-log">
      {history.map((e) => {
        const meta = FINDING_EVENT_ACTION_META[e.action]
        return (
          <li key={e.id} className="event-log__item">
            <span className={`event-log__icon event-log__icon--${meta?.tone ?? 'default'}`} aria-hidden="true">{ACTION_ICONS[e.action]}</span>
            <div className="event-log__body">
              <div className="event-log__title">{meta?.label ?? e.action}</div>
              {e.note && <p className="event-log__note">{e.note}</p>}
              <div className="event-log__actor">
                {e.actorName && <UserAvatar avatarKey={e.actorAvatarKey} name={e.actorName} className="event-log__avatar" />}
                <span>{e.actorName || 'Hệ thống tự ghi nhận'} · <time dateTime={e.createdAt}>{formatDateTime(e.createdAt)}</time></span>
              </div>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
