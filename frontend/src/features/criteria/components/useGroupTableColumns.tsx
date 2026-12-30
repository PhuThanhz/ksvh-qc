import { RightOutlined } from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import { TableActions } from '@/components/data-display/TableActions'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import type { CriterionGroup } from '@/features/criteria/criteria.types'
import { PERMISSIONS } from '@/permissions'
import { formatDateTime } from '@/utils/format-date'
import { actionColumnWidth } from '@/components/data-display/tableActions.utils'

const ACTIVE_META = {
  active: { label: 'Đang dùng', tone: 'success' as const },
  inactive: { label: 'Ngưng', tone: 'default' as const },
}

interface ColumnHandlers {
  onEdit: (group: CriterionGroup) => void
  onAddCriterion: (group: CriterionGroup) => void
  onViewCriteria: (group: CriterionGroup) => void
  onDelete: (group: CriterionGroup) => void
}

export function useGroupTableColumns({
  onEdit,
  onAddCriterion,
  onViewCriteria,
  onDelete,
}: ColumnHandlers): ColumnsType<CriterionGroup> {
  return [
    {
      title: '#',
      key: 'index',
      width: 50,
      align: 'center',
      render: (_, __, index) => index + 1,
    },
    {
      title: 'Mã nhóm',
      className: 'col-code',
      dataIndex: 'code',
      key: 'code',
      width: 175,
      render: (code: string) => <span className="code-tag--blue">{code}</span>,
    },
    {
      title: 'Tên nhóm tiêu chí',
      dataIndex: 'name',
      key: 'name',
      width: 340,
      render: (name: string, g: CriterionGroup) => (
        <span
          className="cell-title-link"
          title="Xem chi tiết nhóm và danh sách tiêu chí kiểm soát"
          onClick={() => onViewCriteria(g)}
          style={{
            fontSize: 13.5,
            textDecoration: g.active ? 'none' : 'line-through',
          }}
        >
          {name}
        </span>
      ),
    },
    {
      title: 'Công ty áp dụng',
      dataIndex: 'companyName',
      key: 'companyName',
      width: 230,
      render: (comp?: string | null) => comp ?? 'Dùng chung toàn hệ thống',
    },
    {
      title: 'Số lượng tiêu chí',
      dataIndex: 'criterionCount',
      key: 'criterionCount',
      width: 150,
      render: (count: number, g: CriterionGroup) => (
        <button type="button" className="count-link" onClick={() => onViewCriteria(g)}>
          {count} tiêu chí
          <RightOutlined />
        </button>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'active',
      key: 'active',
      width: 135,
      render: (a: boolean) => <StatusBadge status={a ? 'active' : 'inactive'} meta={ACTIVE_META} />,
    },
    { title: 'Cập nhật lần cuối', dataIndex: 'updatedAt', key: 'updatedAt', width: 185, render: formatDateTime },
    {
      title: 'Thao tác',
      key: 'actions',
      width: actionColumnWidth(4),
      // Ghim mép phải bằng CSS sticky (.col-actions), không làm đổi bố cục các cột khác.
      className: 'col-actions',
      align: 'center' as const,
      render: (_, g: CriterionGroup) => (
        <TableActions
          recordName={g.name}
          onView={() => onViewCriteria(g)}
          viewLabel="Xem chi tiết nhóm tiêu chí"
          onAdd={() => onAddCriterion(g)}
          addLabel="Thêm tiêu chí vào nhóm"
          addAccess={PERMISSIONS.CRITERIA.MANAGE}
          onEdit={() => onEdit(g)}
          editLabel="Chỉnh sửa nhóm tiêu chí"
          editAccess={PERMISSIONS.CRITERIA.MANAGE}
          onDelete={() => onDelete(g)}
          deleteLabel="Xoá nhóm tiêu chí"
          deleteAccess={PERMISSIONS.CRITERIA.MANAGE}
        />
      ),
    },
  ]
}
