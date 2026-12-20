import { RightOutlined } from '@ant-design/icons'
import { Grid, Table, Tag } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import type { MouseEvent } from 'react'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { assignmentTiming } from '@/features/inspections/components/planReview.utils'
import { RestaurantPriorWarningTag } from '@/features/inspections/components/RestaurantPriorWarningTag'
import { INSPECTION_STATUS_META } from '@/features/inspections/constants/status'
import type { PlanAssignmentResponse, PlanResponse } from '@/features/inspections/inspection.types'
import { formatDate } from '@/utils/format-date'

function Restaurant({ row, plan }: { row: PlanAssignmentResponse; plan: PlanResponse }) {
  return (
    <>
      <div className="record-rows__name">{row.restaurantName}</div>
      <div className="plan-cell-sub">{row.restaurantCode}</div>
      {row.priorUnresolvedCount > 0 && (
        <RestaurantPriorWarningTag restaurantId={row.restaurantId} count={row.priorUnresolvedCount} beforeDate={plan.startDate} />
      )}
    </>
  )
}

function Scope({ row }: { row: PlanAssignmentResponse }) {
  const topics = row.topicNames.length > 0 ? row.topicNames.map((n) => <Tag key={n} color="orange">{n}</Tag>) : '—'
  return (
    <>
      <div>{row.templateName ?? topics}</div>
      {row.issue && <div className="plan-issue">{row.issue}</div>}
    </>
  )
}

function Schedule({ row, plan }: { row: PlanAssignmentResponse; plan: PlanResponse }) {
  const timing = assignmentTiming(row, plan)
  return (
    <>
      <div>{row.scheduledDate ? formatDate(row.scheduledDate) : 'Tự xếp lịch'}</div>
      {row.deadline && row.deadline !== plan.endDate && <div className="plan-cell-sub">Hạn {formatDate(row.deadline)}</div>}
      {timing && <div className={timing === 'Trễ hạn' ? 'plan-progress__late' : 'plan-progress__warn'}>{timing}</div>}
    </>
  )
}

type OpenInspection = (inspectionId: number) => void

function Inspection({ row }: { row: PlanAssignmentResponse }) {
  if (!row.inspectionStatus) return <span className="plan-cell-sub">Chưa có phiếu</span>
  return (
    <>
      <StatusBadge status={row.inspectionStatus} meta={INSPECTION_STATUS_META} />
      <div className="plan-cell-sub">{row.inspectionCode}</div>
    </>
  )
}

/** Mũi tên cuối dòng: chuột bấm cả dòng, bàn phím và trình đọc màn hình dùng nút này. */
function OpenArrow({ row, onOpen }: { row: PlanAssignmentResponse; onOpen?: OpenInspection }) {
  const id = row.inspectionId
  if (!id || !onOpen) return null
  return (
    <button type="button" className="plan-row-open" aria-label={`Xem tiến trình phiếu ${row.inspectionCode}`} onClick={() => onOpen(id)}>
      <RightOutlined aria-hidden="true" />
    </button>
  )
}

/** Bấm vào dòng để mở phiếu; bỏ qua khi bấm nút, thẻ cảnh báo trong dòng hoặc đang bôi đen chữ. */
function rowOpenProps(row: PlanAssignmentResponse, onOpen?: OpenInspection) {
  const id = row.inspectionId
  if (!id || !onOpen) return {}
  return {
    className: 'plan-row--open',
    onClick: (e: MouseEvent<HTMLElement>) => {
      const target = e.target as HTMLElement
      if (!e.currentTarget.contains(target) || target.closest('button, a, .ant-tag') || window.getSelection()?.toString()) return
      onOpen(id)
    },
  }
}

/** Danh sách phân công của kế hoạch: bảng ở màn rộng, từng dòng gọn ở điện thoại và iPad dọc. */
export function PlanAssignmentList({ plan, rows, onOpenInspection }: { plan: PlanResponse; rows: PlanAssignmentResponse[]; onOpenInspection?: OpenInspection }) {
  const screens = Grid.useBreakpoint()
  // Phiếu sinh ra khi duyệt kế hoạch; chưa dòng nào có phiếu thì bỏ hẳn cột, không hiện cả cột "Chưa có phiếu"
  const hasInspections = plan.status === 'APPROVED' && (plan.assignments ?? []).some((a) => a.inspectionId)

  if (!screens.lg) {
    return (
      <ul className="record-rows">
        {rows.map((r) => (
          <li key={r.id} {...rowOpenProps(r, onOpenInspection)}>
            <div className="record-rows__main">
              <Restaurant row={r} plan={plan} />
              <div className="record-rows__who">{r.inspectorName}</div>
              <div className="plan-cell-sub"><Scope row={r} /></div>
            </div>
            <div className="record-rows__side">
              <Schedule row={r} plan={plan} />
              {hasInspections && <Inspection row={r} />}
            </div>
            <OpenArrow row={r} onOpen={onOpenInspection} />
          </li>
        ))}
      </ul>
    )
  }

  const columns: ColumnsType<PlanAssignmentResponse> = [
    { title: '#', width: 50, responsive: ['xl'], align: 'center', render: (_, __, i) => i + 1 },
    { title: 'Nhà hàng', key: 'restaurant', render: (_, r) => <Restaurant row={r} plan={plan} /> },
    { title: 'Chuyên viên', dataIndex: 'inspectorName', key: 'inspectorName', width: hasInspections ? '14%' : '17%' },
    { title: 'Mẫu phiếu / Chuyên đề', key: 'scope', width: hasInspections ? '24%' : '34%', render: (_, r) => <Scope row={r} /> },
    { title: 'Ngày dự kiến', key: 'schedule', width: 138, render: (_, r) => <Schedule row={r} plan={plan} /> },
    ...(hasInspections
      ? [{ title: 'Phiếu kiểm tra', key: 'inspection', width: 186, render: (_: unknown, r: PlanAssignmentResponse) => <Inspection row={r} /> }]
      : []),
    ...(hasInspections && onOpenInspection
      ? [{ key: 'open', width: 44, align: 'center' as const, render: (_: unknown, r: PlanAssignmentResponse) => <OpenArrow row={r} onOpen={onOpenInspection} /> }]
      : []),
  ]
  return (
    <Table
      columns={columns}
      dataSource={rows}
      rowKey="id"
      pagination={false}
      size="small"
      onRow={(r) => rowOpenProps(r, onOpenInspection)}
      locale={{ emptyText: 'Kế hoạch chưa có nhà hàng nào' }}
    />
  )
}
