import { Flex, Segmented, Typography } from 'antd'
import { useState } from 'react'
import { SteadyHeight } from '@/components/layout/SteadyHeight'
import { PlanAssignmentList } from '@/features/inspections/components/PlanAssignmentList'
import { type AssignmentFilter, groupAssignments } from '@/features/inspections/components/planReview.utils'
import type { PlanResponse } from '@/features/inspections/inspection.types'

const FILTERS: { value: AssignmentFilter; label: string }[] = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'LATE', label: 'Trễ hạn' },
  { value: 'OUTSTANDING', label: 'Chưa nộp' },
  { value: 'SUBMITTED', label: 'Đã nộp' },
]

interface Props {
  plan: PlanResponse
  /** Mở từ tab Trễ hạn: chọn sẵn các nhà hàng trễ hạn. */
  startWithLate?: boolean
  /** Mở phiếu của một nhà hàng; bỏ trống = không có quyền xem phiếu. */
  onOpenInspection?: (inspectionId: number) => void
}

/** Danh sách nhà hàng của kế hoạch; đã duyệt thì lọc được theo việc còn lại. */
export function PlanAssignmentSection({ plan, startWithLate, onOpenInspection }: Props) {
  const [picked, setPicked] = useState<AssignmentFilter>(startWithLate ? 'LATE' : 'ALL')
  const groups = groupAssignments(plan)
  // Nhóm đang chọn có thể hết nhà hàng sau khi dữ liệu tải lại → về "Tất cả"
  const filter = groups[picked].length > 0 ? picked : 'ALL'
  const canFilter = plan.status === 'APPROVED' && groups.ALL.length > 1
  return (
    <Flex vertical gap={8}>
      <Flex justify="space-between" align="center" gap={8} wrap>
        <Typography.Text strong>Danh sách nhà hàng ({groups.ALL.length})</Typography.Text>
        {canFilter && (
          <Segmented<AssignmentFilter>
            aria-label="Lọc nhà hàng"
            className="plan-assign-filter"
            value={filter}
            onChange={setPicked}
            options={FILTERS.map((f) => ({
              value: f.value,
              label: `${f.label} (${groups[f.value].length})`,
              disabled: groups[f.value].length === 0,
            }))}
          />
        )}
      </Flex>
      <SteadyHeight>
        <PlanAssignmentList plan={plan} rows={groups[canFilter ? filter : 'ALL']} onOpenInspection={onOpenInspection} />
      </SteadyHeight>
    </Flex>
  )
}
