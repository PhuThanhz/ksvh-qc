import { Col, Form, Row } from 'antd'
import type { Control } from 'react-hook-form'
import { FormInput } from '@/components/data-entry/FormInput'
import { FormNumber } from '@/components/data-entry/FormNumber'
import { FormSelect } from '@/components/data-entry/FormSelect'
import { FormSwitch } from '@/components/data-entry/FormSwitch'
import { FormTextarea } from '@/components/data-entry/FormTextarea'
import { IMPACT_LEVELS } from '@/features/criteria/criteria.types'
import type { CriterionFormValues } from '@/features/criteria/schemas/criteria.schema'

const IMPACT_META: Record<number, { label: string; desc: string }> = {
  1: { label: 'Mức 1 – Rất nhẹ', desc: 'Theo dõi & nhắc nhở tại ca trực' },
  2: { label: 'Mức 2 – Nhẹ', desc: 'Khắc phục có kế hoạch (hạn 30 ngày)' },
  3: { label: 'Mức 3 – Trung bình', desc: 'Khắc phục nhanh & phòng ngừa (hạn 7 ngày)' },
  4: { label: 'Mức 4 – Nặng (ATTP / PCCC)', desc: 'Khắc phục khẩn cấp trong 24h & báo cáo lãnh đạo' },
  5: { label: 'Mức 5 – Nghiêm trọng', desc: 'Đình chỉ hạng mục vi phạm, lập biên bản tức thì' },
}

const IMPACT_OPTIONS = IMPACT_LEVELS.map((v) => ({
  value: v,
  label: `${IMPACT_META[v]?.label ?? `Mức ${v}`} (${IMPACT_META[v]?.desc})`,
}))

interface CriterionSingleFieldsProps {
  control: Control<CriterionFormValues>
  groupOptions: { value: number; label: string }[]
  editing: boolean
  onSubmit: () => void
}

export function CriterionSingleFields({
  control,
  groupOptions,
  editing,
  onSubmit,
}: CriterionSingleFieldsProps) {
  return (
    <Form layout="vertical" onFinish={onSubmit}>
      <button type="submit" hidden />

      <div
        style={{
          padding: '14px 16px 4px',
          borderRadius: 12,
          border: '1px solid #e2e8f0',
          background: '#ffffff',
          marginBottom: 14,
        }}
      >
        <Row gutter={12}>
          <Col xs={24} md={12}>
            <FormSelect<CriterionFormValues, number>
              control={control}
              name="groupId"
              label="Thuộc Nhóm tiêu chí"
              required
              showSearch={{ optionFilterProp: 'label' }}
              placeholder="Chọn nhóm tiêu chí"
              options={groupOptions}
            />
          </Col>
          <Col xs={24} md={8}>
            <FormInput
              control={control}
              name="code"
              label="Mã tiêu chí (Tự sinh)"
              required
              maxLength={30}
              placeholder="VD: TC-VS-01"
            />
          </Col>
          <Col xs={24} md={4}>
            <FormNumber
              control={control}
              name="sortOrder"
              label="Thứ tự"
              required
              min={0}
              max={9999}
              precision={0}
            />
          </Col>
          <Col span={24}>
            <FormInput
              control={control}
              name="name"
              label="Nội dung tiêu chí kiểm soát"
              required
              autoFocus={!editing}
              maxLength={300}
              placeholder="VD: Nhiệt độ bảo quản tủ đông đạt chuẩn (-18°C đến -22°C)"
            />
          </Col>
        </Row>
      </div>

      <div
        style={{
          padding: '14px 16px 4px',
          borderRadius: 12,
          border: '1px solid #e2e8f0',
          background: '#ffffff',
          marginBottom: 14,
        }}
      >
        <Row gutter={12}>
          <Col span={24}>
            <FormTextarea
              control={control}
              name="checkMethod"
              label="Phương pháp đánh giá / Kiểm tra thực tế"
              autoSize={{ minRows: 2, maxRows: 4 }}
              maxLength={4000}
              placeholder="VD: Dùng nhiệt kế kiểm chuẩn đo nhiệt độ trung tâm tủ đông tại 3 vị trí..."
            />
          </Col>
          <Col span={24}>
            <FormTextarea
              control={control}
              name="evidenceRequired"
              label="Hồ sơ / Bằng chứng minh chứng bắt buộc"
              autoSize={{ minRows: 2, maxRows: 4 }}
              maxLength={4000}
              placeholder="VD: Chụp ảnh màn hình nhiệt kế kiểm chuẩn và tem date dán trên tủ..."
              extra="Khi đánh giá Không đạt, chuyên viên bắt buộc chụp hình ảnh/video minh chứng cụ thể."
            />
          </Col>
        </Row>
      </div>

      <div
        style={{
          padding: '14px 16px 4px',
          borderRadius: 12,
          border: '1px solid #e2e8f0',
          background: '#f8fafc',
        }}
      >
        <Row gutter={16} align="middle">
          <Col xs={24} md={16}>
            <FormSelect<CriterionFormValues, number>
              control={control}
              name="baseImpact"
              label="Mức độ ảnh hưởng cơ sở (Base Impact)"
              required
              options={IMPACT_OPTIONS}
              extra="Điểm rủi ro = Mức độ ảnh hưởng × Tần suất vi phạm trong kỳ"
            />
          </Col>
          <Col xs={24} md={8}>
            <FormSwitch
              control={control}
              name="active"
              label="Trạng thái áp dụng"
              checkedChildren="Đang dùng"
              unCheckedChildren="Tạm ngưng"
            />
          </Col>
        </Row>
      </div>
    </Form>
  )
}
