import { DatePicker, Form, Input, Radio } from 'antd'
import type { Dayjs } from 'dayjs'
import { FormSection } from '@/components/data-entry/FormSection'
import { PhotoUploadInput } from '@/features/inspections/components/PhotoUploadInput'

interface PlanSectionProps {
  today: Dayjs
  maxDeadline: Dayjs
  remediationDays: number
  riskLevelCode?: string
}

export function FindingRemediationPlanSection({
  today,
  maxDeadline,
  remediationDays,
  riskLevelCode,
}: PlanSectionProps) {
  return (
    <FormSection hint={`Hạn tối đa ${maxDeadline.format('DD/MM/YYYY')} (${remediationDays} ngày${riskLevelCode ? `, mức ${riskLevelCode}` : ''}).`}>
      <Form.Item name="remediationPlan" label="Biện pháp khắc phục" rules={[{ required: true, message: 'Vui lòng nhập kế hoạch' }]}>
        <Input.TextArea autoSize={{ minRows: 3, maxRows: 10 }} placeholder="Việc sẽ làm để khắc phục và phòng ngừa tái diễn" />
      </Form.Item>
      <Form.Item name="remediationDeadline" label="Ngày hẹn hoàn thành" rules={[{ required: true, message: 'Vui lòng chọn ngày hẹn' }]}>
        <DatePicker
          style={{ width: '100%' }}
          format="DD/MM/YYYY"
          disabledDate={(d) => d.isBefore(today, 'day') || d.isAfter(maxDeadline, 'day')}
        />
      </Form.Item>
    </FormSection>
  )
}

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
