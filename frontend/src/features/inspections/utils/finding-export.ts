import dayjs from 'dayjs'
import type { FindingResponse } from '@/features/inspections/inspection.types'
import { exportToCsv } from '@/utils/export-csv'
import { formatDate } from '@/utils/format-date'

export function exportFindingsToCsv(list: FindingResponse[]) {
  if (list.length === 0) return
  exportToCsv(
    `danh-sach-loi-khac-phuc-${dayjs().format('YYYYMMDD')}`,
    [
      { header: 'Mã lỗi', accessor: (f) => `#${f.id}` },
      { header: 'Mã phiếu', accessor: (f) => f.inspectionCode },
      { header: 'Nhà hàng', accessor: (f) => f.restaurantName },
      { header: 'Chuyên viên KSVH', accessor: (f) => f.inspectorName ?? '' },
      { header: 'Cửa hàng trưởng', accessor: (f) => f.storeManagerName ?? '' },
      { header: 'OBM phụ trách', accessor: (f) => f.obmName ?? '' },
      { header: 'Người nghiệm thu', accessor: (f) => f.verifiedByName ?? '' },
      { header: 'Mã tiêu chí', accessor: (f) => f.criterionCode },
      { header: 'Tiêu chí', accessor: (f) => f.criterionName },
      { header: 'Trọng số gốc', accessor: (f) => f.baseImpact },
      { header: 'Ảnh hưởng hiệu lực', accessor: (f) => f.effectiveImpact },
      { header: 'Lần vi phạm', accessor: (f) => f.violationCount },
      { header: 'Điểm rủi ro', accessor: (f) => f.calculatedScore },
      { header: 'Mức rủi ro', accessor: (f) => f.riskLevelCode },
      { header: 'Trạng thái', accessor: (f) => f.status },
      { header: 'Hạn khắc phục', accessor: (f) => formatDate(f.deadlineDate) },
      { header: 'Ghi chú khắc phục', accessor: (f) => f.remediationNote || f.remediationPlan || '' },
      { header: 'Nguyên nhân', accessor: (f) => f.rootCause ?? '' },
      { header: 'Cách phòng tái diễn', accessor: (f) => f.preventiveAction ?? '' },
    ],
    list,
  )
}
