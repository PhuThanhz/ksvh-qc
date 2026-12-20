import { Form, Input, Radio } from 'antd'
import { FormSection } from '@/components/data-entry/FormSection'
import { PhotoUploadInput } from '@/features/inspections/components/PhotoUploadInput'

interface SubmitSectionProps {
  isPhotoProcessing: boolean
  onSelectPhoto: () => void
}

export function FindingRemediationSubmitSection({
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
          <Radio value={false}>Chưa đạt: yêu cầu làm lại</Radio>
        </Radio.Group>
      </Form.Item>
      <Form.Item name="comment" label="Nhận xét">
        <Input.TextArea autoSize={{ minRows: 2, maxRows: 8 }} placeholder="Đánh giá sau khi kiểm tra lại" />
      </Form.Item>
    </FormSection>
  )
}
