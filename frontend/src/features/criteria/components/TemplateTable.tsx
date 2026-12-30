import { CopyOutlined } from '@ant-design/icons'
import { Tag } from 'antd'
import { ClampText } from '@/components/data-display/ClampText'
import { DataTable, type DataTableProps } from '@/components/data-display/DataTable'
import { MobileRecordCard } from '@/components/data-display/MobileRecordCard'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { TableActions } from '@/components/data-display/TableActions'
import type { Template } from '@/features/criteria/criteria.types'
import { PERMISSIONS } from '@/permissions'
import { formatDateTime } from '@/utils/format-date'
import { actionColumnWidth } from '@/components/data-display/tableActions.utils'

const ACTIVE_META = {
  active: { label: 'Đang dùng', tone: 'success' as const },
  inactive: { label: 'Ngưng', tone: 'default' as const },
}

interface TemplateTableProps extends Omit<DataTableProps<Template>, 'columns' | 'rowKey'> {
  onView: (t: Template) => void
  onEdit: (t: Template) => void
  onCopy: (t: Template) => void
  onDelete: (t: Template) => void
}

export function TemplateTable({ onView, onEdit, onCopy, onDelete, ...props }: TemplateTableProps) {
  return (
    <DataTable<Template>
      {...props}
      rowKey="id"
      scroll={{ x: 1500 }}
      onRowClick={onView}
      compact={{
        main: 'name',
        hide: ['index', 'code', 'inspectionType', 'companyName'],
        sub: (t) => `${t.code} · ${t.inspectionType === 'SURPRISE' ? 'Đột xuất' : 'Định kỳ'}`,
        widths: { criterionCount: 110, active: 125, updatedAt: 165 },
      }}
      mobileRender={(t) => {
        const isSurprise = t.inspectionType === 'SURPRISE' || t.inspectionType?.toLowerCase().includes('đột')
        return (
          <MobileRecordCard
            code={<span className="code-tag--blue">{t.code}</span>}
            status={<StatusBadge status={t.active ? 'active' : 'inactive'} meta={ACTIVE_META} />}
            title={t.name}
            subtitle={t.description || undefined}
            onClick={() => onView(t)}
            meta={[
              {
                label: 'Loại mẫu',
                value: <Tag color={isSurprise ? 'orange' : 'blue'}>{isSurprise ? 'Đột xuất' : 'Định kỳ'}</Tag>,
              },
              { label: 'Tiêu chí', value: `${t.criterionCount} tiêu chí` },
              { label: 'Công ty áp dụng', value: t.companyName ?? 'Dùng chung toàn hệ thống', fullWidth: true },
              { label: 'Cập nhật lần cuối', value: formatDateTime(t.updatedAt) },
            ]}
            actions={
              <TableActions
                onView={() => onView(t)}
                onAdd={() => onCopy(t)}
                addLabel="Nhân bản mẫu phiếu"
                addIcon={<CopyOutlined />}
                addAccess={PERMISSIONS.CRITERIA.MANAGE}
                onEdit={() => onEdit(t)}
                editAccess={PERMISSIONS.CRITERIA.MANAGE}
                onDelete={() => onDelete(t)}
                deleteAccess={PERMISSIONS.CRITERIA.MANAGE}
                recordName={t.name}
              />
            }
          />
        )
      }}
      columns={[
        {
          title: '#',
          key: 'index',
          width: 56,
          align: 'center',
          render: (_: unknown, __: unknown, index: number) =>
            ((props.params?.page ?? 0) * (props.params?.size ?? 20)) + index + 1,
        },
        {
          title: 'Mã mẫu',
          className: 'col-code',
          dataIndex: 'code',
          key: 'code',
          sorter: true,
          width: 150,
          render: (code: string, t: Template) => (
            <Tag className="code-tag--blue" onClick={() => onView(t)}>
              {code}
            </Tag>
          ),
        },
        {
          title: 'Tên mẫu phiếu kiểm tra',
          dataIndex: 'name',
          key: 'name',
          sorter: true,
          width: 330,
          render: (name: string, t: Template) => <ClampText className="cell-title-link" text={name} onClick={() => onView(t)} />,
        },
        {
          title: 'Loại mẫu',
          dataIndex: 'inspectionType',
          key: 'inspectionType',
          sorter: true,
          width: 115,
          render: (type: string | null | undefined) => {
            const isSurprise = type === 'SURPRISE' || type?.toLowerCase().includes('đột')
            return isSurprise ? (
              <Tag color="orange">
                Đột xuất
              </Tag>
            ) : (
              <Tag color="blue">
                Định kỳ
              </Tag>
            )
          },
        },
        {
          title: 'Công ty áp dụng',
          dataIndex: 'companyName',
          key: 'companyName',
          sorter: true,
          width: 270,
          render: (companyName: string | null | undefined) => <ClampText text={companyName ?? 'Dùng chung toàn hệ thống'} />,
        },
        {
          title: 'Tiêu chí',
          dataIndex: 'criterionCount',
          key: 'criterionCount',
          sorter: true,
          align: 'center',
          width: 120,
          render: (cnt: number) => `${cnt} tiêu chí`,
        },
        {
          title: 'Trạng thái',
          dataIndex: 'active',
          key: 'active',
          sorter: true,
          width: 135,
          render: (a: boolean) => <StatusBadge status={a ? 'active' : 'inactive'} meta={ACTIVE_META} />,
        },
        { title: 'Cập nhật lần cuối', dataIndex: 'updatedAt', key: 'updatedAt', sorter: true, width: 185, render: formatDateTime },
        {
          title: 'Thao tác',
          key: 'actions',
          width: actionColumnWidth(4),
          // Ghim mép phải bằng CSS sticky (.col-actions), không làm đổi bố cục các cột khác.
      className: 'col-actions',
          align: 'center' as const,
          render: (_: unknown, t: Template) => (
            <TableActions
              onView={() => onView(t)}
              onAdd={() => onCopy(t)}
              addLabel="Nhân bản mẫu phiếu"
              addIcon={<CopyOutlined />}
              addAccess={PERMISSIONS.CRITERIA.MANAGE}
              onEdit={() => onEdit(t)}
              editAccess={PERMISSIONS.CRITERIA.MANAGE}
              onDelete={() => onDelete(t)}
              deleteAccess={PERMISSIONS.CRITERIA.MANAGE}
              recordName={t.name}
            />
          ),
        },
      ]}
    />
  )
}

