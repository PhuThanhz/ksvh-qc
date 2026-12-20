import { Image } from 'antd'
import { FindingRemediationInfo } from '@/features/inspections/components/FindingRemediationInfo'
import type { InspectionItemResponse, ItemResult } from '@/features/inspections/inspection.types'
import { isVideoUrl, parseMediaUrls, toMediaUrl } from '@/utils/media-url'

const RESULT: Record<ItemResult, { label: string; className: string }> = {
  PASS: { label: 'Đạt', className: 'qc-report-row__result qc-report-row__result--pass' },
  FAIL: { label: 'Không đạt', className: 'qc-status qc-tone--red' },
  NA: { label: 'N/A', className: 'qc-report-row__result' },
  UNRATED: { label: 'Chưa chấm', className: 'qc-report-row__result' },
}

/** Một tiêu chí trong biên bản (chỉ đọc): kết quả là chữ, lỗi mới có nhãn màu kèm ghi chú và ảnh. */
export function ReportCriterionRow({ item, index }: { item: InspectionItemResponse; index: number }) {
  const result = RESULT[item.result]
  const media = parseMediaUrls(item.evidenceUrls)
  return (
    <li className="qc-report-row">
      <span className="qc-report-row__index">{index}</span>
      <div className="qc-report-row__body">
        <div className="qc-report-row__name">{item.criterionName}</div>
        <div className="qc-report-row__meta">{item.criterionCode} · Ảnh hưởng {item.baseImpact}/5</div>
      </div>
      <span className={result.className}>{result.label}</span>
      <div className="qc-report-row__detail">
        {item.comment && <p className="qc-report-row__note">{item.comment}</p>}
        {item.findingStatus === 'DISMISSED' && <p className="qc-report-row__meta">Lỗi đã được huỷ theo kết luận khiếu nại.</p>}
        {media.length > 0 && (
          <div className="qc-report-row__media">
            <Image.PreviewGroup>
              {media.map((url, i) => isVideoUrl(url)
                ? <video key={url} src={toMediaUrl(url)} controls playsInline />
                : <Image key={url} src={toMediaUrl(url)} alt={`Bằng chứng ${i + 1}: ${item.criterionName}`} width={72} height={72} loading="lazy" />)}
            </Image.PreviewGroup>
          </div>
        )}
        <FindingRemediationInfo findingId={item.findingId} findingDescription={item.findingDescription} findingEvidenceUrls={item.findingEvidenceUrls}
          remediationPlan={item.remediationPlan} remediationEvidenceUrls={item.remediationEvidenceUrls} remediationNote={item.remediationNote}
          rootCause={item.rootCause} preventiveAction={item.preventiveAction} />
      </div>
    </li>
  )
}
