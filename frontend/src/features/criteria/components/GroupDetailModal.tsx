import { withClientSort } from '@/utils/table-sort'
import {
  AppstoreOutlined,
  ArrowRightOutlined,
  EditOutlined,
  PlusOutlined,
  SearchOutlined,
} from '@ant-design/icons'
import { Button, Empty, Flex, Input, Space, Table } from 'antd'
import { DetailDrawer, DetailSection } from '@/components/feedback/detail'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { toCompactColumns, type CompactTable } from '@/components/data-display/compactColumns'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { TableActions } from '@/components/data-display/TableActions'
import { ROUTES } from '@/constants/routes'
import { ImpactTag } from '@/features/criteria/components/ImpactTag'
import type { Criterion, CriterionGroup } from '@/features/criteria/criteria.types'
import { useCriteriaList } from '@/features/criteria/hooks/useCriteria'
import { useIsCompactTable } from '@/hooks/useIsCompactTable'
import { PERMISSIONS, ProtectedAction } from '@/permissions'
import { actionColumnWidth } from '@/components/data-display/tableActions.utils'
import { handleTableRowClick } from '@/utils/table-row-click'

const DETAIL_COMPACT: CompactTable<Criterion> = {
  main: 'name',
  hide: ['idx', 'code'],
  sub: (c) => c.code,
  widths: { baseImpact: 124, active: 118 },
}

const ACTIVE_META = {
  active: { label: 'Đang dùng', tone: 'success' as const },
  inactive: { label: 'Ngưng', tone: 'default' as const },
}

export interface GroupDetailModalProps {
  open: boolean
  group?: CriterionGroup
  onClose: () => void
  onEditGroup?: (group: CriterionGroup) => void
  onAddCriterion?: (group: CriterionGroup) => void
  onViewCriterion?: (criterion: Criterion) => void
  onEditCriterion?: (criterion: Criterion) => void
}

/** Modal xem chi tiết nhóm tiêu chí và toàn bộ các tiêu chí nhỏ bên trong. */
export function GroupDetailModal({
  open,
  group,
  onClose,
  onEditGroup,
  onAddCriterion,
  onViewCriterion,
  onEditCriterion,
}: GroupDetailModalProps) {
  const navigate = useNavigate()
  const compact = useIsCompactTable()
  const [keyword, setKeyword] = useState('')

  const { data: criteriaData, isLoading } = useCriteriaList(
    {
      groupId: group?.id,
      page: 0,
      size: 100,
    },
    Boolean(open && group?.id),
  )

  const filteredList = useMemo(() => {
    const list = criteriaData?.items ?? []
    if (!keyword.trim()) return list
    const q = keyword.trim().toLowerCase()
    return list.filter(
      (c) =>
        c.code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        (c.checkMethod && c.checkMethod.toLowerCase().includes(q)),
    )
  }, [criteriaData?.items, keyword])

  if (!group) return null
  const totalCount = criteriaData?.items.length ?? group.criterionCount ?? 0

  return (
    <DetailDrawer
      open={open}
      onClose={onClose}
      icon={<AppstoreOutlined />}
      title={
        <Flex align="center" gap={10} wrap="wrap">
          <span>{group.name}</span>
          <span className="code-tag--blue">{group.code}</span>
          <StatusBadge status={group.active ? 'active' : 'inactive'} meta={ACTIVE_META} />
        </Flex>
      }
      stats={[
        { label: 'Số tiêu chí', value: totalCount },
        { label: 'Thứ tự', value: group.sortOrder },
        { label: 'Công ty áp dụng', value: group.companyName ?? 'Toàn hệ thống' },
      ]}
      actions={
        <Space wrap>
          <Button icon={<ArrowRightOutlined />} onClick={() => { onClose(); navigate(`${ROUTES.admin.criteria}?groupId=${group.id}`) }}>
            Xem toàn bộ danh sách tiêu chí
          </Button>
          {onAddCriterion && (
            <ProtectedAction access={PERMISSIONS.CRITERIA.MANAGE}>
              <Button icon={<PlusOutlined />} onClick={() => { onClose(); onAddCriterion(group) }}>
                Thêm tiêu chí
              </Button>
            </ProtectedAction>
          )}
          {onEditGroup && (
            <ProtectedAction access={PERMISSIONS.CRITERIA.MANAGE}>
              <Button type="primary" icon={<EditOutlined />} onClick={() => { onClose(); onEditGroup(group) }}>
                Chỉnh sửa nhóm
              </Button>
            </ProtectedAction>
          )}
        </Space>
      }
    >
      <DetailSection
        flush
        title="Tiêu chí trong nhóm"
        extra={
          <Input
            className="detail-search"
            prefix={<SearchOutlined />}
            placeholder="Tìm theo mã hoặc tên"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            allowClear
          />
        }
      >
        <Table<Criterion>
          rowKey="id"
          className="table-even"
          tableLayout="fixed"
          scroll={{ x: compact ? 580 : 900 }}
          size="small"
          loading={isLoading}
          dataSource={filteredList}
          pagination={{ pageSize: 20, hideOnSinglePage: true, size: 'small' }}
          onRow={
            onViewCriterion
              ? (c) => ({
                  onClick: (e) => handleTableRowClick(e, () => onViewCriterion(c)),
                  style: { cursor: 'pointer' },
                })
              : undefined
          }
          locale={{ emptyText: <Empty description="Nhóm này chưa có tiêu chí nào" image={Empty.PRESENTED_IMAGE_SIMPLE} /> }}
          columns={(() => {
            const cols = withClientSort<Criterion>([
              { title: '#', key: 'idx', width: 44, align: 'center', render: (_, __, i) => i + 1 },
              {
                title: 'Mã tiêu chí',
                dataIndex: 'code',
                key: 'code',
                width: 150,
                className: 'col-code',
                render: (code: string) => <span className="code-tag--blue">{code}</span>,
              },
              {
                title: 'Nội dung tiêu chí kiểm soát',
                dataIndex: 'name',
                key: 'name',
                render: (name: string, c) => (
                  <div>
                    <div
                      style={{
                        fontWeight: 600,
                        color: c.active ? '#0f172a' : '#94a3b8',
                        fontSize: 13.5,
                        textDecoration: c.active ? 'none' : 'line-through',
                        ...(compact
                          ? {
                              display: '-webkit-box',
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: 'vertical',
                              overflow: 'hidden',
                            }
                          : undefined),
                      }}
                    >
                      {name}
                    </div>
                    {!compact && c.checkMethod && (
                      <div style={{ fontSize: 12, color: '#64748b', marginTop: 3 }}>
                        {c.checkMethod}
                      </div>
                    )}
                  </div>
                ),
              },
              {
                title: 'Ảnh hưởng',
                dataIndex: 'baseImpact',
                key: 'baseImpact',
                // Mở ra thấy ngay tiêu chí ảnh hưởng nặng nhất
                defaultSortOrder: 'descend',
                width: 170,
                align: 'center',
                render: (val: number) => <ImpactTag value={val} />,
              },
              {
                title: 'Trạng thái',
                dataIndex: 'active',
                key: 'active',
                width: 140,
                render: (act: boolean) => <StatusBadge status={act ? 'active' : 'inactive'} meta={ACTIVE_META} />,
              },
              {
                title: 'Thao tác',
                key: 'actions',
                width: actionColumnWidth(2),
                className: 'col-actions',
                align: 'center' as const,
                render: (_, c) => (
                  <TableActions
                    recordName={c.name}
                    onView={onViewCriterion ? () => onViewCriterion(c) : undefined}
                    viewLabel="Xem chi tiết tiêu chí"
                    onEdit={onEditCriterion ? () => { onClose(); onEditCriterion(c) } : undefined}
                    editLabel="Chỉnh sửa tiêu chí"
                    editAccess={PERMISSIONS.CRITERIA.MANAGE}
                  />
                ),
              },
            ])
            return compact ? toCompactColumns(cols, DETAIL_COMPACT) : cols
          })()}
        />
      </DetailSection>
    </DetailDrawer>
  )
}
