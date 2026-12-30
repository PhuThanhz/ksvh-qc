import { Form, Input } from 'antd'
import { FormSection } from '@/components/data-entry/FormSection'
import { PhotoUploadInput } from '@/features/inspections/components/PhotoUploadInput'
import { ReviewerRow } from '@/features/inspections/components/ReviewerRow'
import { reviewerRoleLabel } from '@/features/inspections/constants/reviewer'
import { useAppealPanel } from '@/features/inspections/hooks/useInspectionData'
import { getErrorMessage } from '@/lib/http'

interface Props {
  findingId?: number
  onSelectPhoto: () => void
  isPhotoProcessing: boolean
}

export function FindingAppealFormSection({ findingId, onSelectPhoto, isPhotoProcessing }: Props) {
  const { data: panel = [], isLoading, error } = useAppealPanel(findingId)

  return (
    <>
      <FormSection>
        <Form.Item name="appealReason" label="Lý do khiếu nại" rules={[{ required: true, whitespace: true, message: 'Vui lòng nhập lý do khiếu nại' }]}>
          <Input.TextArea autoSize={{ minRows: 3, maxRows: 8 }} placeholder="Vì sao bạn cho rằng lỗi này chưa đúng?" />
        </Form.Item>
        <Form.Item name="appealEvidenceUrls" label="Ảnh bằng chứng">
          <PhotoUploadInput loading={isPhotoProcessing} onSelect={onSelectPhoto} />
        </Form.Item>
      </FormSection>
      <FormSection title="Người xét khiếu nại" hint="Nếu ý kiến khác nhau, Quản lý KSVH sẽ họp và kết luận.">
        {panel.map((p) => (
          <div key={p.id} className="reviewer-row">
            <ReviewerRow name={p.fullName} role={reviewerRoleLabel(p.roles)} />
          </div>
        ))}
        {isLoading && <p className="reviewer-picker__empty">Đang tải…</p>}
        {error && <p className="reviewer-picker__empty" role="alert">{getErrorMessage(error)}</p>}
      </FormSection>
    </>
  )
}
