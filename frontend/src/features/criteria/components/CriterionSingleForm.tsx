import {
  CheckCircleFilled,
  CloseCircleFilled,
  FileSearchOutlined,
  InfoCircleFilled,
  ProfileOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons'
import { Col, Form, Row } from 'antd'
import React from 'react'
import { useWatch, type Control, type UseFormSetValue } from 'react-hook-form'
import { FormInput } from '@/components/data-entry/FormInput'
import { FormNumber } from '@/components/data-entry/FormNumber'
import { FormSelect } from '@/components/data-entry/FormSelect'
import { FormSwitch } from '@/components/data-entry/FormSwitch'
import { FormTextarea } from '@/components/data-entry/FormTextarea'
import { getImpactConfig, IMPACT_OPTIONS } from '@/features/criteria/components/criterionImpact.constants'
import { IMPACT_LEVELS, type Criterion } from '@/features/criteria/criteria.types'
import type { CriterionFormValues } from '@/features/criteria/schemas/criteria.schema'

export interface CriterionSingleFormProps {
  control: Control<CriterionFormValues>
  setValue?: UseFormSetValue<CriterionFormValues>
  criterion?: Criterion
  groupOptions: { value: number; label: string }[]
  onSubmit: () => void
}

export const CriterionSingleForm = React.memo(function CriterionSingleForm({
  control,
  setValue,
  criterion,
  groupOptions,
  onSubmit,
}: CriterionSingleFormProps) {
  const baseImpact = useWatch({ control, name: 'baseImpact' }) ?? 2
  const active = useWatch({ control, name: 'active' }) ?? true
  const impactInfo = getImpactConfig(baseImpact)

  return (
    <Form layout="vertical" onFinish={() => void onSubmit()} className="criterion-single-form">
      <button type="submit" hidden />

      {/* Khối 1: Định danh & Nhóm tiêu chí */}
      <div className="drawer-form-card">
        <div className="drawer-form-card__header">
          <span className="drawer-form-card__badge drawer-form-card__badge--blue">
            <ProfileOutlined /> 1. Định danh & Phân nhóm
          </span>
          <span className="drawer-form-card__hint">Nhóm tiêu chí, mã số tự sinh & nội dung mô tả</span>
        </div>
        <div className="drawer-form-card__body">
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
              <FormInput control={control} name="code" label="Mã tiêu chí (Tự sinh)" required maxLength={30} placeholder="VD: TC-VS-01" />
            </Col>
            <Col xs={24} md={4}>
              <FormNumber control={control} name="sortOrder" label="Thứ tự" required min={0} max={9999} precision={0} />
            </Col>
            <Col span={24}>
              <FormInput
                control={control}
                name="name"
                label="Nội dung tiêu chí kiểm soát"
                required
                autoFocus={!criterion}
                maxLength={300}
                placeholder="VD: Nhiệt độ bảo quản tủ đông đạt chuẩn (-18°C đến -22°C)"
              />
            </Col>
          </Row>
        </div>
      </div>

      {/* Khối 2: Phương pháp & Bằng chứng nghiệm thu */}
      <div className="drawer-form-card">
        <div className="drawer-form-card__header">
          <span className="drawer-form-card__badge drawer-form-card__badge--emerald">
            <FileSearchOutlined /> 2. Phương pháp & Bằng chứng kiểm tra
          </span>
          <span className="drawer-form-card__hint">Hướng dẫn thẩm định và quy định chứng từ thực tế</span>
        </div>
        <div className="drawer-form-card__body">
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
              />
              <div className="drawer-evidence-callout">
                <InfoCircleFilled />
                <span>
                  Khi đánh giá <b>Không đạt</b>, chuyên viên KSVH bắt buộc phải chụp ảnh / video minh chứng cụ thể gắn kèm biên bản.
                </span>
              </div>
            </Col>
          </Row>
        </div>
      </div>

      {/* Khối 3: Mức độ ảnh hưởng cơ sở & Trạng thái */}
      <div className="drawer-form-card">
        <div className="drawer-form-card__header">
          <span className="drawer-form-card__badge drawer-form-card__badge--amber">
            <ThunderboltOutlined /> 3. Mức độ tác động rủi ro cơ sở
          </span>
          <span className="drawer-form-card__hint">Xác định trọng số vi phạm (1 - 5) phục vụ tính điểm rủi ro</span>
        </div>
        <div className="drawer-form-card__body">
          <Row gutter={16} align="top">
            <Col xs={24} md={16}>
              <FormSelect<CriterionFormValues, number>
                control={control}
                name="baseImpact"
                label="Mức độ ảnh hưởng cơ sở (Base Impact)"
                required
                options={IMPACT_OPTIONS}
              />

              {/* Dải chọn nhanh mức 1 -> 5 */}
              {setValue && (
                <div className="drawer-impact-chips">
                  {IMPACT_LEVELS.map((lvl) => {
                    const cfg = getImpactConfig(lvl)
                    const isSelected = baseImpact === lvl
                    return (
                      <button
                        type="button"
                        key={lvl}
                        className={`drawer-impact-chip ${isSelected ? 'drawer-impact-chip--active' : ''}`}
                        style={{
                          borderColor: isSelected ? cfg.color : '#e2e8f0',
                          background: isSelected ? cfg.activeBg : '#ffffff',
                          color: isSelected ? cfg.color : '#475569',
                        }}
                        onClick={() => setValue('baseImpact', lvl, { shouldDirty: true, shouldValidate: true })}
                      >
                        <span className="drawer-impact-chip__title">Mức {lvl}</span>
                        <span className="drawer-impact-chip__sub">{lvl} điểm</span>
                      </button>
                    )
                  })}
                </div>
              )}

              {/* Khối hiển thị trực quan thông tin mức rủi ro đang chọn */}
              <div
                className="drawer-impact-preview"
                style={{
                  background: impactInfo.bg,
                  border: `1px solid ${impactInfo.border}`,
                }}
              >
                <div className="drawer-impact-preview__left">
                  <span
                    className="drawer-impact-preview__badge"
                    style={{
                      background: impactInfo.color,
                      color: '#ffffff',
                    }}
                  >
                    <ThunderboltOutlined /> {impactInfo.name}
                  </span>
                  <span className="drawer-impact-preview__sla">
                    ⏱️ {impactInfo.sla}
                  </span>
                </div>
                <span className="drawer-impact-preview__formula">
                  ⚡ Điểm rủi ro = Mức {baseImpact} × Tần suất vi phạm
                </span>
              </div>
            </Col>

            <Col xs={24} md={8}>
              <div style={{ marginTop: 2 }}>
                <FormSwitch
                  control={control}
                  name="active"
                  label="Trạng thái áp dụng"
                  checkedChildren="Đang dùng"
                  unCheckedChildren="Tạm ngưng"
                />
              </div>

              <div
                className="drawer-status-card"
                style={{
                  marginTop: 10,
                  background: active ? '#f0fdf4' : '#f8fafc',
                  borderColor: active ? '#bbf7d0' : '#e2e8f0',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {active ? (
                    <CheckCircleFilled style={{ color: '#16a34a', fontSize: 16 }} />
                  ) : (
                    <CloseCircleFilled style={{ color: '#94a3b8', fontSize: 16 }} />
                  )}
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: active ? '#15803d' : '#64748b' }}>
                      {active ? 'Tiêu chí đang áp dụng' : 'Tạm ngưng áp dụng'}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#64748b' }}>
                      {active ? 'Xuất hiện trong các mẫu phiếu đánh giá' : 'Ẩn khỏi danh sách tạo phiếu mới'}
                    </div>
                  </div>
                </div>
              </div>
            </Col>
          </Row>
        </div>
      </div>
    </Form>
  )
})
