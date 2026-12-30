import { Form, Input, Radio } from 'antd'
import { FormSection } from '@/components/data-entry/FormSection'
import type { FindingResponse } from '@/features/inspections/inspection.types'

interface ReviewSectionProps {
  finding?: FindingResponse
}

export function FindingReviewFormSection({ finding }: ReviewSectionProps) {
  return (
    <>
      <FormSection title="Lý do khiếu nại của nhà hàng">
        <p className="sheet-note">{finding?.appealReason || '—'}</p>
      </FormSection>
      <FormSection title="Thẩm định">
        <Form.Item name="verdict" label="Ý kiến" rules={[{ required: true }]}>
          <Radio.Group className="sheet-radio">
            <Radio value="FINDING_VALID">Giữ lỗi: đúng thực tế vi phạm</Radio>
            <Radio value="FINDING_INVALID">Bỏ lỗi: khiếu nại đúng hoặc do ngoại cảnh</Radio>
          </Radio.Group>
        </Form.Item>
        <Form.Item name="comment" label="Căn cứ">
          <Input.TextArea autoSize={{ minRows: 2, maxRows: 8 }} placeholder="Lý do giữ hoặc bỏ lỗi" />
        </Form.Item>
      </FormSection>
    </>
  )
}

export function FindingMeetingConcludeSection() {
  return (
    <FormSection title="Kết luận họp" hint="Các thẩm định viên chưa thống nhất. Quản lý KSVH chủ trì họp và đưa ra kết luận cuối cùng.">
      <Form.Item name="conclusion" label="Kết luận" rules={[{ required: true }]}>
        <Radio.Group className="sheet-radio">
          <Radio value="UPHELD">Giữ lỗi: yêu cầu khắc phục</Radio>
          <Radio value="DISMISSED">Bỏ lỗi: chấp nhận khiếu nại</Radio>
        </Radio.Group>
      </Form.Item>
      <Form.Item name="meetingNotes" label="Biên bản họp" rules={[{ required: true, whitespace: true, message: 'Vui lòng nhập tóm tắt biên bản họp' }]}>
        <Input.TextArea autoSize={{ minRows: 3, maxRows: 10 }} placeholder="Thành phần tham gia, nội dung thảo luận, kết luận" />
      </Form.Item>
    </FormSection>
  )
}
