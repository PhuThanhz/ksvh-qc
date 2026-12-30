import dayjs from 'dayjs'
import { INSPECTION_STATUS_META } from '@/features/inspections/constants/status'
import { INSPECTION_KIND_LABEL, INSPECTION_MODE_LABEL, type InspectionResponse } from '@/features/inspections/inspection.types'
import { getComplianceGrade, inspectionLateDays } from '@/features/inspections/utils/inspection-metrics'
import { exportToCsv } from '@/utils/export-csv'
import { formatDate } from '@/utils/format-date'

/** Phiếu chưa nộp thì chưa có điểm chính thức. */
const scoreOf = (i: InspectionResponse) => (i.submittedAt ? (i.adjustedComplianceScore ?? i.complianceScore) : null)

export function exportInspectionsToCsv(list: readonly InspectionResponse[]) {
  exportToCsv(
    `danh-sach-bien-ban-kiem-tra-${dayjs().format('YYYYMMDD')}`,
    [
      { header: 'Mã phiếu', accessor: (i) => i.code },
      { header: 'Nhà hàng', accessor: (i) => i.restaurantName },
      { header: 'Mẫu / Chuyên đề', accessor: (i) => i.templateName ?? (i.topicNames.join(', ') || 'Chuyên đề') },
      { header: 'Loại', accessor: (i) => INSPECTION_KIND_LABEL[i.inspectionType] },
      { header: 'Hình thức', accessor: (i) => INSPECTION_MODE_LABEL[i.inspectionMode] },
      { header: 'Chuyên viên', accessor: (i) => i.inspectorName },
      { header: 'Trạng thái', accessor: (i) => INSPECTION_STATUS_META[i.status].label },
      { header: 'Hạn chấm', accessor: (i) => (i.dueDate ? formatDate(i.dueDate) : '') },
      { header: 'Trễ (ngày)', accessor: (i) => inspectionLateDays(i) || '' },
      { header: 'Ngày nộp', accessor: (i) => (i.submittedAt ? formatDate(i.submittedAt) : '') },
      { header: 'Điểm tuân thủ sau khiếu nại (%)', accessor: (i) => scoreOf(i) ?? '' },
      { header: 'Xếp loại', accessor: (i) => getComplianceGrade(scoreOf(i), i.maxRiskLevel).label },
      { header: 'Số tiêu chí không đạt', accessor: (i) => i.failedCriteria },
      { header: 'Điểm rủi ro', accessor: (i) => i.totalRiskScore },
      { header: 'Mức rủi ro cao nhất', accessor: (i) => i.maxRiskLevel ?? '' },
      { header: 'Ngày tạo', accessor: (i) => formatDate(i.createdAt) },
    ],
    list,
  )
}
