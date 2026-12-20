import { withClientSort } from '@/utils/table-sort'
import { Empty, Flex, Spin, Table, Typography } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useEffect, useMemo } from 'react'
import { RiskLevelTag } from '@/components/data-display/RiskLevelTag'
import { useVerificationCandidates } from '@/features/inspections/hooks/useVerificationAndSurprise'
import type { CandidateFindingResponse } from '@/features/inspections/inspection.types'
import { formatDate } from '@/utils/format-date'

interface Props {
  restaurantId?: number
  /** undefined = chưa khởi tạo (tự chọn tất cả khi tải xong); [] = người dùng đã bỏ chọn hết. */
  value?: number[]
  onChange: (findingIds: number[]) => void
}

export function VerificationCandidateSelector({ restaurantId, value, onChange }: Props) {
  const { data: candidates, isLoading } = useVerificationCandidates(restaurantId)
  const selected = value ?? []

  // Tự động chọn tất cả lỗi khi tải danh sách lần đầu
  useEffect(() => {
    if (candidates && candidates.length > 0 && value === undefined) {
      onChange(candidates.map((c) => c.id))
    }
  }, [candidates, onChange, value])

  const columns: ColumnsType<CandidateFindingResponse> = useMemo(
    () => [
      {
        title: 'Mã & Tiêu chí',
        className: 'col-code',
        key: 'criterion',
        render: (_, r) => (
          <div>
            <span className="code-tag--blue" style={{ marginRight: 6 }}>{r.criterionCode}</span> {r.criterionName}
            {r.groupName && (
              <div style={{ fontSize: 12, color: 'var(--app-text-secondary)' }}>{r.groupName}</div>
            )}
          </div>
        ),
      },
      {
        title: 'Mức rủi ro',
        dataIndex: 'riskLevelCode',
        key: 'riskLevelCode',
        width: 100,
        render: (code: string) => <RiskLevelTag code={code} />,
      },
      {
        title: 'Ghi chú khắc phục',
        key: 'remediationNote',
        render: (_, r) => (
          <div>
            <Typography.Text style={{ fontSize: 13 }}>
              {r.remediationNote || r.remediationPlan || 'Không có ghi chú'}
            </Typography.Text>
            {r.remediationEvidenceUrls && (
              <div style={{ fontSize: 12, color: 'var(--app-primary)' }}>Có ảnh bằng chứng khắc phục</div>
            )}
          </div>
        ),
      },
      {
        title: 'Hạn khắc phục',
        dataIndex: 'deadlineDate',
        key: 'deadlineDate',
        width: 120,
        render: (d: string) => formatDate(d),
      },
    ],
    []
  )

  if (!restaurantId) {
    return (
      <p className="sheet-note">Chọn nhà hàng để xem các lỗi chờ nghiệm thu.</p>
    )
  }

  if (isLoading) {
    return (
      <Flex justify="center" style={{ padding: 24 }}>
        <Spin description="Đang tải danh sách lỗi cần nghiệm thu..." />
      </Flex>
    )
  }

  if (!candidates || candidates.length === 0) {
    return (
      <Empty
        image={Empty.PRESENTED_IMAGE_SIMPLE}
        description="Nhà hàng này không có lỗi nào chờ nghiệm thu"
        style={{ margin: '16px 0' }}
      />
    )
  }

  return (
    <div>
      <Flex justify="space-between" align="center" className="sheet-row">
        <span className="sheet-row__text">
          Đã chọn {selected.length}/{candidates.length} lỗi
        </span>
        <Typography.Link
          onClick={() => {
            if (selected.length === candidates.length) {
              onChange([])
            } else {
              onChange(candidates.map((c) => c.id))
            }
          }}
        >
          {selected.length === candidates.length ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
        </Typography.Link>
      </Flex>

      <Table<CandidateFindingResponse>
        rowKey="id"
        size="small"
        columns={withClientSort(columns, { criterion: (r) => r.criterionName, remediationNote: (r) => r.remediationNote })}
        dataSource={candidates}
        pagination={false}
        rowSelection={{
          selectedRowKeys: selected,
          onChange: (keys) => onChange(keys.map(Number)),
        }}
        scroll={{ x: 'max-content' }}
      />
    </div>
  )
}
