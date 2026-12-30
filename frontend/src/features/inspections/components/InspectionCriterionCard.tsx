import { TextArea } from 'antd-mobile'
import { memo, type ChangeEvent } from 'react'
import { mobileToast } from '@/components/feedback/mobileFeedback'
import { CriterionEvidenceSection } from '@/features/inspections/components/CriterionEvidenceSection'
import { FindingRemediationInfo } from '@/features/inspections/components/FindingRemediationInfo'
import { usePhotoCapture } from '@/features/media'
import { ExecutionResultSegmented } from '@/features/inspections/components/mobile/ExecutionResultSegmented'
import {
  criterionAnchorId,
  getMissingRequirement,
  MISSING_MESSAGE,
} from '@/features/inspections/components/mobile/ExecutionValidation'
import type { InspectionItemResponse, ItemResult } from '@/features/inspections/inspection.types'

export interface CriterionRating {
  result: ItemResult
  comment?: string
  evidenceUrls?: string
}

interface Props {
  index: number
  item: InspectionItemResponse
  rating: CriterionRating
  /** Các hàm cập nhật nháp theo criterionId (ổn định qua useCallback, không cần so trong memo). */
  onSetResult: (criterionId: number, res: ItemResult) => void
  onSetComment: (criterionId: number, comment: string) => void
  onSetEvidence: (criterionId: number, evidenceUrls: string) => void
  inspectionId?: number
  inspectorName?: string
  restaurantName?: string
  gpsCoords?: string
  /** Tô viền đỏ khi bấm Gửi mà tiêu chí này còn thiếu. */
  highlighted?: boolean
}

/** Từ mức này thì trên điện thoại vẫn ghi mức ảnh hưởng; mức thấp hơn ẩn đi cho gọn. */
const HIGH_IMPACT = 4

const splitUrls = (urls?: string) => (urls ? urls.split(',').map((u) => u.trim()).filter(Boolean) : [])

export const InspectionCriterionCard = memo(function InspectionCriterionCard({
  index,
  item,
  rating,
  onSetResult,
  onSetComment,
  onSetEvidence,
  inspectionId,
  inspectorName,
  restaurantName,
  gpsCoords,
  highlighted = false,
}: Props) {
  const photo = usePhotoCapture()
  const isBusy = photo.step === 'processing' || photo.step === 'uploading'
  const handleSetResult = (res: ItemResult) => onSetResult(item.criterionId, res)
  const handleSetComment = (comment: string) => onSetComment(item.criterionId, comment)
  const handleSetEvidence = (evidenceUrls: string) => onSetEvidence(item.criterionId, evidenceUrls)

  const onCapturePhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    const lines: string[] = []
    if (restaurantName) lines.push(`Nhà hàng: ${restaurantName}`)
    if (inspectorName) lines.push(`Chuyên viên: ${inspectorName}`)
    if (gpsCoords) lines.push(gpsCoords)

    const captured = await photo.process(file, lines, {
      inspectionId: inspectionId ?? 0,
      criterionId: item.criterionId,
    })
    if (captured) {
      handleSetEvidence([...splitUrls(rating.evidenceUrls), captured.objectKey].join(', '))
      if (captured.isOffline) mobileToast.info('Đã lưu trên máy, tự tải lên khi có mạng')
      else mobileToast.success('Đã tải bằng chứng lên')
    }
  }

  const onRemovePhoto = (urlToRemove: string) => {
    handleSetEvidence(splitUrls(rating.evidenceUrls).filter((u) => u !== urlToRemove).join(', '))
  }

  const commentPlaceholder = rating.result === 'NA'
      ? 'Vì sao không áp dụng?'
      : item.findingId
        ? 'Vì sao nghiệm thu chưa đạt?'
        : 'Mô tả lỗi'

  const evidenceList = splitUrls(rating.evidenceUrls)

  const missing = getMissingRequirement(rating)
  const showError = highlighted && missing !== null
  // Nhắc bắt buộc luôn hiện khi đã chọn Không đạt / N/A mà còn thiếu; "chưa chấm" chỉ hiện khi bị tô lỗi.
  const showHint = missing !== null && (missing !== 'UNRATED' || showError)

  return (
    <div
      id={criterionAnchorId(item.criterionId)}
      className={`ios-criterion${showError ? ' ios-criterion--error' : ''}`}
    >
      <div className="ios-criterion__main">
        <div className="ios-criterion__head">
          <span className="ios-criterion__index">{index}</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="ios-criterion__title">{item.criterionName}</div>
            <div className={`ios-criterion__meta${item.baseImpact >= HIGH_IMPACT ? ' ios-criterion__meta--high' : ''}`}>
              <span className="ios-criterion__code">{item.criterionCode} · </span>Ảnh hưởng {item.baseImpact}/5
            </div>
          </div>
        </div>
        <ExecutionResultSegmented value={rating.result} onChange={handleSetResult} />
      </div>

      <FindingRemediationInfo
        findingId={item.findingId}
        findingDescription={item.findingDescription}
        findingEvidenceUrls={item.findingEvidenceUrls}
        remediationPlan={item.remediationPlan}
        remediationEvidenceUrls={item.remediationEvidenceUrls}
        remediationNote={item.remediationNote}
        rootCause={item.rootCause}
        preventiveAction={item.preventiveAction}
      />

      {showHint && missing && (
        <div role="alert" className={`ios-criterion__hint${showError ? ' ios-criterion__hint--error' : ''}`}>
          {MISSING_MESSAGE[missing]}
        </div>
      )}

      {(rating.result === 'FAIL' || rating.result === 'NA') && (
        <div className="ios-criterion__detail">
          <TextArea
            className="ios-criterion__textarea"
            placeholder={commentPlaceholder}
            rows={2}
            autoSize={{ minRows: 2, maxRows: 6 }}
            value={rating.comment ?? ''}
            onChange={handleSetComment}
          />

          {rating.result === 'FAIL' && (
            <CriterionEvidenceSection
              evidenceList={evidenceList}
              isBusy={isBusy}
              photoStep={photo.step}
              photoProgress={photo.progress}
              photoError={photo.error}
              onCapturePhoto={onCapturePhoto}
              onRemovePhoto={onRemovePhoto}
            />
          )}
        </div>
      )}
    </div>
  )
}, (prev, next) =>
  prev.index === next.index &&
  prev.item === next.item &&
  prev.highlighted === next.highlighted &&
  prev.inspectionId === next.inspectionId &&
  prev.inspectorName === next.inspectorName &&
  prev.restaurantName === next.restaurantName &&
  prev.gpsCoords === next.gpsCoords &&
  prev.rating.result === next.rating.result &&
  prev.rating.comment === next.rating.comment &&
  prev.rating.evidenceUrls === next.rating.evidenceUrls
)
