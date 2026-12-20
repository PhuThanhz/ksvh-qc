import {
  AppstoreOutlined,
  CalendarOutlined,
  FilePdfOutlined,
  FileProtectOutlined,
  PrinterOutlined,
  UserOutlined,
} from '@ant-design/icons'
import { Button, Skeleton, Space } from 'antd'
import { lazy, Suspense, useState } from 'react'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { ErrorState } from '@/components/feedback/ErrorState'
import { DetailDrawer, type DetailStat } from '@/components/feedback/detail'
import { InspectionCriteriaResults } from '@/features/inspections/components/InspectionCriteriaResults'
import { InspectionProgressSteps } from '@/features/inspections/components/InspectionProgressSteps'
import { InspectionOverviewPanel } from '@/features/inspections/components/InspectionOverviewPanel'
import { INSPECTION_STATUS_META } from '@/features/inspections/constants/status'
import { useInspection, useInspectionItems } from '@/features/inspections/hooks/useInspectionData'
import { INSPECTION_KIND_LABEL, INSPECTION_MODE_LABEL, type InspectionResponse } from '@/features/inspections/inspection.types'
import { formatInspectionDuration, getComplianceGrade } from '@/features/inspections/utils/inspection-metrics'
import { reportApi } from '@/features/reports/api/report.api'
import { useNotify } from '@/hooks/useNotify'
import { formatDate, formatDateTime } from '@/utils/format-date'

const InspectionPrintModal = lazy(() =>
  import('./InspectionPrintModal').then((m) => ({ default: m.InspectionPrintModal })),
)

interface Props {
  open: boolean
  inspectionId?: number
  onClose: () => void
}

const GRADE_TONE = { A: 'good', B: 'default', C: 'warning', FAIL: 'danger' } as const

function inspectionStats(ins: InspectionResponse): DetailStat[] {
  const score = ins.adjustedComplianceScore ?? ins.complianceScore
  const grade = getComplianceGrade(score, ins.maxRiskLevel)
  // Phiếu chưa chấm tiêu chí nào: không tô xanh như đã đạt.
  const unscored = ins.passedCriteria + ins.failedCriteria + ins.naCriteria === 0
  return [
    {
      label: 'Điểm tuân thủ',
      value: score == null ? '—' : `${score.toLocaleString('vi-VN')}%`,
      hint: !ins.submittedAt && score != null
        ? 'Tạm tính, phiếu chưa nộp'
        : score !== ins.complianceScore && ins.complianceScore != null
        ? `${grade.label} · trước khiếu nại ${ins.complianceScore.toLocaleString('vi-VN')}%`
        : grade.label,
      tone: score == null || !ins.submittedAt ? 'default' : GRADE_TONE[grade.grade],
    },
    {
      label: 'Kết quả chấm',
      value: unscored ? '—' : `${ins.passedCriteria}/${ins.totalCriteria} đạt`,
      hint: unscored ? 'Chưa chấm' : `${ins.failedCriteria} không đạt · ${ins.naCriteria} không áp dụng`,
      tone: unscored ? 'default' : ins.failedCriteria > 0 ? 'warning' : 'good',
    },
    {
      label: 'Điểm rủi ro',
      value: unscored ? '—' : `${ins.totalRiskScore} điểm`,
      hint: ins.maxRiskLevel ? `Mức cao nhất: ${ins.maxRiskLevel}` : unscored ? 'Chưa chấm' : 'Không có vi phạm',
      tone: unscored ? 'default' : ins.maxRiskLevel === 'M4' || ins.maxRiskLevel === 'M3' ? 'danger' : ins.maxRiskLevel ? 'warning' : 'good',
    },
    {
      label: 'Thời lượng',
      value: ins.checkinAt ? formatInspectionDuration(ins.checkinAt, ins.submittedAt) : '—',
      hint: ins.submittedAt ? `Nộp ${formatDateTime(ins.submittedAt)}` : 'Chưa nộp',
      tone: 'default',
    },
  ]
}

/** Chi tiết biên bản kiểm tra: hero + chỉ số + tab Tổng quan / Tiêu chí đánh giá. */
export function InspectionDetailModal({ open, inspectionId, onClose }: Props) {
  const { data: ins, isLoading, isError, refetch } = useInspection(open ? inspectionId : undefined)
  // Danh sách này có kèm tình trạng xử lý của từng lỗi, ins.items thì không
  const items = useInspectionItems(open ? inspectionId : undefined)
  const [printOpen, setPrintOpen] = useState(false)
  const [downloadingPdf, setDownloadingPdf] = useState(false)
  const notify = useNotify()

  const handleExportPdf = async () => {
    if (!ins?.id) return
    setDownloadingPdf(true)
    try {
      const name = await reportApi.exportInspectionPdf(ins.id)
      notify.success(`Đã xuất file PDF ${name}`)
    } catch {
      notify.error('Không thể xuất file PDF phiếu kiểm tra')
    } finally {
      setDownloadingPdf(false)
    }
  }

  return (
    <DetailDrawer
      open={open}
      onClose={onClose}
      icon={<FileProtectOutlined />}
      title={ins ? `Phiếu kiểm tra ${ins.code}` : 'Phiếu kiểm tra'}
      hero={
        ins && {
          avatar: <FileProtectOutlined />,
          title: ins.restaurantName,
          status: <StatusBadge status={ins.status} meta={INSPECTION_STATUS_META} />,
          description: ins.templateName || ins.topicNames.join(', '),
          chips: [
            { icon: <AppstoreOutlined />, label: `${INSPECTION_KIND_LABEL[ins.inspectionType]} · ${INSPECTION_MODE_LABEL[ins.inspectionMode]}` },
            { icon: <UserOutlined />, label: ins.inspectorName },
            ...(ins.checkinAt ? [{ icon: <CalendarOutlined />, label: formatDate(ins.checkinAt) }] : []),
          ],
        }
      }
      stats={ins ? inspectionStats(ins) : undefined}
      lead={ins && <InspectionProgressSteps ins={ins} items={items.data ?? []} />}
      tabs={
        ins && [
          {
            key: 'items',
            label: `Kết quả chấm (${ins.items?.length ?? 0})`,
            children: <InspectionCriteriaResults key={ins.id} items={items.data ?? ins.items ?? []} />,
          },
          { key: 'overview', label: 'Thông tin', children: <InspectionOverviewPanel ins={ins} /> },
        ]
      }
      audit={ins && { createdAt: formatDateTime(ins.createdAt), updatedAt: ins.completedAt && formatDateTime(ins.completedAt) }}
      actions={
        ins && (
          <Space size={8}>
            <Button icon={<FilePdfOutlined />} loading={downloadingPdf} onClick={handleExportPdf}>
              Tải PDF
            </Button>
            <Button type="primary" icon={<PrinterOutlined />} onClick={() => setPrintOpen(true)}>
              In biên bản
            </Button>
          </Space>
        )
      }
    >
      {ins?.cancelReason && <p className="plan-overview__alert plan-overview__alert--danger">Đã huỷ: {ins.cancelReason}</p>}
      {isError && !ins && <ErrorState onRetry={() => void refetch()} />}
      <Skeleton active loading={isLoading} paragraph={{ rows: 8 }} />
      {ins && printOpen && (
        <Suspense fallback={null}>
          <InspectionPrintModal open={printOpen} inspection={{ ...ins, items: items.data ?? ins.items }} onClose={() => setPrintOpen(false)} />
        </Suspense>
      )}
    </DetailDrawer>
  )
}
