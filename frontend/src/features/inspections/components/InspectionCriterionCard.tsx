import { TextArea, Toast } from 'antd-mobile'
import { memo, type ChangeEvent } from 'react'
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
  readOnly?: boolean
  /** Tô viền đỏ khi bấm Gửi mà tiêu chí này còn thiếu. */
  highlighted?: boolean
}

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
  readOnly = false,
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
      Toast.show({
        // antd-mobile Toast không có icon 'warning' (sẽ hiện chữ thô) → để trống khi lưu ngoại tuyến.
        icon: captured.isOffline ? undefined : 'success',
        content: captured.isOffline ? 'Đã lưu ngoại tuyến (tự đồng bộ khi có mạng)' : 'Đã tải bằng chứng lên',
      })
    }
  }

  const onRemovePhoto = (urlToRemove: string) => {
    handleSetEvidence(splitUrls(rating.evidenceUrls).filter((u) => u !== urlToRemove).join(', '))
  }

  const commentPlaceholder = readOnly
    ? rating.result === 'NA' ? 'Không có lý do' : 'Không có mô tả'
    : rating.result === 'NA'
      ? 'Lý do chọn N/A (bắt buộc: thiết bị cũ, ngoại cảnh...)'
      : item.findingId
        ? 'Lý do nghiệm thu chưa đạt (bắt buộc)...'
        : 'Mô tả lỗi vi phạm phát hiện (bắt buộc)...'

  const evidenceList = splitUrls(rating.evidenceUrls)

  const missing = readOnly ? null : getMissingRequirement(rating)
  const showError = highlighted && missing !== null
  // Nhắc bắt buộc luôn hiện khi đã chọn Không đạt / N/A mà còn thiếu; "chưa chấm" chỉ hiện khi bị tô lỗi.
  const showHint = missing !== null && (missing !== 'UNRATED' || showError)

  return (
    <div
      id={criterionAnchorId(item.criterionId)}
      className={`ios-criterion${showError ? ' ios-criterion--error' : ''}`}
    >
      <div className="ios-criterion__head">
        <span className="ios-criterion__index">{index}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="ios-criterion__title">{item.criterionName}</div>
          <div className="ios-criterion__meta">
            {item.criterionCode} · Ảnh hưởng {item.baseImpact}/5
          </div>
        </div>
      </div>

      <FindingRemediationInfo
        findingId={item.findingId}
        findingDescription={item.findingDescription}
        findingEvidenceUrls={item.findingEvidenceUrls}
        remediationPlan={item.remediationPlan}
        remediationEvidenceUrls={item.remediationEvidenceUrls}
        remediationNote={item.remediationNote}
      />

      <ExecutionResultSegmented value={rating.result} disabled={readOnly} onChange={handleSetResult} />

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
            readOnly={readOnly}
            value={rating.comment ?? ''}
            onChange={handleSetComment}
          />

          {rating.result === 'FAIL' && (
            <CriterionEvidenceSection
              evidenceList={evidenceList}
              readOnly={readOnly}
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
  prev.readOnly === next.readOnly &&
  prev.highlighted === next.highlighted &&
  prev.inspectionId === next.inspectionId &&
  prev.inspectorName === next.inspectorName &&
  prev.restaurantName === next.restaurantName &&
  prev.gpsCoords === next.gpsCoords &&
  prev.rating.result === next.rating.result &&
  prev.rating.comment === next.rating.comment &&
  prev.rating.evidenceUrls === next.rating.evidenceUrls
)
