import { TextArea, Toast } from 'antd-mobile'
import { memo, type ChangeEvent, type CSSProperties } from 'react'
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

const INDEX_BADGE_STYLE: CSSProperties = {
  flex: 'none', minWidth: 26, height: 26, padding: '0 6px', borderRadius: 'var(--radius-full)',
  background: 'var(--app-info-bg)', color: 'var(--app-info)', fontSize: 12, fontWeight: 700,
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
}

const TEXTAREA_STYLE = {
  '--font-size': '14px', background: 'var(--app-surface)', padding: '8px 10px',
  borderRadius: 'var(--radius-sm)', border: '1px solid var(--app-border)',
} as CSSProperties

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
      style={{
        scrollMarginTop: 84,
        background: 'var(--app-surface)',
        borderRadius: 'var(--radius-lg)',
        padding: 14,
        border: showError ? '2px solid var(--app-danger)' : '1px solid var(--app-border)',
        boxShadow: showError ? '0 0 0 4px var(--app-danger-bg)' : '0 1px 3px rgba(15, 23, 42, 0.06)',
        transition: 'border-color 0.2s, box-shadow 0.2s',
      }}
    >
      <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
        <span style={INDEX_BADGE_STYLE}>{index}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 600, fontSize: 14, lineHeight: 1.4, color: 'var(--app-text)' }}>{item.criterionName}</div>
          <div style={{ fontSize: 12, color: 'var(--app-text-secondary)', marginTop: 2 }}>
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
      />

      <ExecutionResultSegmented value={rating.result} disabled={readOnly} onChange={handleSetResult} />

      {showHint && missing && (
        <div role="alert" style={{ marginTop: 8, fontSize: 12, fontWeight: 600, color: showError ? 'var(--app-danger)' : 'var(--app-warning)' }}>
          ⚠ {MISSING_MESSAGE[missing]}
        </div>
      )}

      {(rating.result === 'FAIL' || rating.result === 'NA') && (
        <div
          style={{
            marginTop: 10,
            padding: 10,
            borderRadius: 'var(--radius-md)',
            background: rating.result === 'FAIL' ? 'var(--app-danger-bg)' : 'var(--app-surface-muted)',
            border: `1px solid ${rating.result === 'FAIL' ? 'var(--app-danger-border)' : 'var(--app-border)'}`,
          }}
        >
          <TextArea
            placeholder={commentPlaceholder}
            rows={2}
            autoSize={{ minRows: 2, maxRows: 6 }}
            readOnly={readOnly}
            value={rating.comment ?? ''}
            onChange={handleSetComment}
            style={TEXTAREA_STYLE}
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
