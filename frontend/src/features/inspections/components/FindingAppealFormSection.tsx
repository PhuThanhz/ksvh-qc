import { Form, Input, Select, Space, Tag } from 'antd'
import { FormSection } from '@/components/data-entry/FormSection'
import { PhotoUploadInput } from '@/features/inspections/components/PhotoUploadInput'
import { useCandidateReviewers } from '@/features/inspections/hooks/useInspectionData'
import type { CandidateReviewerResponse } from '@/features/inspections/inspection.types'
import { stripVietnamese } from '@/utils/auto-code'

interface Props {
  findingId?: number
  onSelectPhoto: () => void
  isPhotoProcessing: boolean
}

export function FindingAppealFormSection({
  findingId,
  onSelectPhoto,
  isPhotoProcessing,
}: Props) {
  const { data: candidates = [], isLoading } = useCandidateReviewers(findingId)

  const candidateMap = new Map<number, CandidateReviewerResponse>(
    candidates.map((c) => [c.id, c]),
  )

  const validateReviewers = (_: unknown, values: number[]) => {
    if (!values || values.length < 2) {
      return Promise.reject(new Error('Vui lòng chọn từ 2 đến 5 người thẩm định'))
    }
    if (values.length > 5) {
      return Promise.reject(new Error('Tối đa 5 người thẩm định'))
    }
    const hasKsvh = values.some((id) => candidateMap.get(id)?.ksvhRep)
    if (!hasKsvh) {
      return Promise.reject(new Error('Bắt buộc phải có ít nhất 1 đại diện phòng KSVH'))
    }
    return Promise.resolve()
  }

  // label là JSX nên antd không tự lọc được: tìm theo chuỗi tên + username, không phân biệt dấu.
  const options = candidates.map((c) => ({
    value: c.id,
    searchText: stripVietnamese(`${c.fullName} ${c.username}`),
    label: (
      <Space size={6}>
        <span>{c.fullName}</span>
        <span style={{ color: 'var(--app-text-secondary)', fontSize: 12 }}>({c.username})</span>
        {c.ksvhRep ? (
          <Tag color="blue" style={{ fontSize: 11, margin: 0 }}>KSVH</Tag>
        ) : (
          <Tag color="orange" style={{ fontSize: 11, margin: 0 }}>OBM</Tag>
        )}
      </Space>
    ),
  }))

  return (
    <>
      <FormSection
        title="Hội đồng thẩm định"
        hint="Chọn 2–5 người, có ít nhất 1 đại diện KSVH. Tất cả cùng ý kiến thì theo ý kiến đó; nếu khác nhau, Quản lý KSVH chủ trì họp. Chuyên viên đã chấm không có trong danh sách."
      >
        <Form.Item name="reviewerIds" label="Người thẩm định" required rules={[{ validator: validateReviewers }]}>
          <Select
            mode="multiple"
            loading={isLoading}
            placeholder="Chọn 2–5 người"
            options={options}
            maxTagCount="responsive"
            showSearch={{
              filterOption: (input, option) => (option?.searchText ?? '').includes(stripVietnamese(input.trim())),
            }}
            notFoundContent="Không tìm thấy người phù hợp"
          />
        </Form.Item>
      </FormSection>
      <FormSection title="Khiếu nại">
        <Form.Item name="appealReason" label="Lý do" rules={[{ required: true, message: 'Vui lòng nhập lý do khiếu nại' }]}>
          <Input.TextArea autoSize={{ minRows: 2, maxRows: 8 }} placeholder="Nguyên nhân khách quan hoặc căn cứ khiếu nại" />
        </Form.Item>
        <Form.Item name="appealEvidenceUrls" label="Ảnh bằng chứng">
          <PhotoUploadInput loading={isPhotoProcessing} onSelect={onSelectPhoto} />
        </Form.Item>
      </FormSection>
    </>
  )
}
