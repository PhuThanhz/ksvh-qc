import { Form, Input, Radio } from 'antd'
import { FormSection } from '@/components/data-entry/FormSection'
import { PhotoUploadInput } from '@/features/inspections/components/PhotoUploadInput'

const ROOT_CAUSE_FIELDS = [
  { name: 'rootCause', label: 'Nguyên nhân', placeholder: 'Vì sao xảy ra lỗi này' },
  { name: 'preventiveAction', label: 'Cách phòng tái diễn', placeholder: 'Làm gì để lỗi không lặp lại' },
]

interface SubmitSectionProps {
  /** Lỗi M3, M4: bắt buộc ghi nguyên nhân và cách phòng tái diễn. */
  rootCauseRequired?: boolean
  isPhotoProcessing: boolean
  onSelectPhoto: () => void
}

export function FindingRemediationSubmitSection({
  rootCauseRequired = false,
  isPhotoProcessing,
  onSelectPhoto,
}: SubmitSectionProps) {
  return (
    <FormSection hint="Chỉ nhận ảnh tải lên qua ứng dụng.">
      <Form.Item
        name="remediationEvidenceUrls"
        label="Ảnh sau khắc phục"
        rules={[{ required: true, message: 'Vui lòng tải ảnh bằng chứng' }]}
      >
        <PhotoUploadInput loading={isPhotoProcessing} onSelect={onSelectPhoto} />
      </Form.Item>
      {rootCauseRequired && ROOT_CAUSE_FIELDS.map((f) => (
        <Form.Item
          key={f.name}
          name={f.name}
          label={f.label}
          rules={[
            { required: true, whitespace: true, message: `Vui lòng nhập ${f.label.toLowerCase()}` },
            { max: 2000, message: `${f.label} tối đa 2000 ký tự` },
          ]}
        >
          <Input.TextArea autoSize={{ minRows: 2, maxRows: 8 }} placeholder={f.placeholder} />
        </Form.Item>
      ))}
      <Form.Item name="remediationNote" label="Ghi chú" rules={[{ max: 2000, message: 'Ghi chú tối đa 2000 ký tự' }]}>
        <Input.TextArea autoSize={{ minRows: 2, maxRows: 8 }} placeholder="Đã làm gì để khắc phục (không bắt buộc)" />
      </Form.Item>
    </FormSection>
  )
}

export function FindingVerifySection() {
  return (
    <FormSection>
      <Form.Item name="passed" label="Kết quả nghiệm thu" rules={[{ required: true }]}>
        <Radio.Group className="sheet-radio">
          <Radio value={true}>Đạt: đóng lỗi</Radio>
          <Radio value={false}>Chưa đạt: trả về Cửa hàng trưởng xem lại</Radio>
        </Radio.Group>
      </Form.Item>
      <Form.Item
        name="comment"
        label="Nhận xét"
        dependencies={['passed']}
        rules={[({ getFieldValue }) => ({ required: getFieldValue('passed') === false, whitespace: true, message: 'Nhập lý do chưa đạt' })]}
      >
        <Input.TextArea autoSize={{ minRows: 2, maxRows: 8 }} placeholder="Đánh giá sau khi kiểm tra lại, bắt buộc nếu chưa đạt" />
      </Form.Item>
    </FormSection>
  )
}
