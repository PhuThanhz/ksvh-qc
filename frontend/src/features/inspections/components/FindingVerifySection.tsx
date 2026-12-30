import { CheckOutlined, CloseOutlined } from '@ant-design/icons'
import { Form, Image, Input, Radio } from 'antd'
import { FormSection } from '@/components/data-entry/FormSection'
import type { FindingResponse } from '@/features/inspections/inspection.types'
import { formatDateTime } from '@/utils/format-date'
import { isVideoUrl, parseMediaUrls, toMediaUrl } from '@/utils/media-url'

interface SideProps {
  title: string
  time?: string | null
  urls?: string | null
  emptyText: string
  notes: { label?: string; text?: string | null }[]
}

/** Một bên của phần đối chiếu: ảnh lớn để soi, chữ ngay bên dưới. */
function EvidenceSide({ title, time, urls, emptyText, notes }: SideProps) {
  const media = parseMediaUrls(urls)
  return (
    <section className="verify-side">
      <header>
        <h4>{title}</h4>
        {time && <time>{formatDateTime(time)}</time>}
      </header>
      {media.length === 0 ? (
        <p className="verify-side__empty">{emptyText}</p>
      ) : (
        <div className={media.length === 1 ? 'verify-side__media verify-side__media--single' : 'verify-side__media'}>
          {media.map((url, i) => isVideoUrl(url)
            ? <video key={url} src={toMediaUrl(url)} controls playsInline aria-label={`${title}, video ${i + 1}`} />
            : <Image key={url} src={toMediaUrl(url)} alt={`${title}, ảnh ${i + 1}`} />)}
        </div>
      )}
      {notes.filter((n) => n.text?.trim()).map((n) => (
        <p key={n.label ?? 'note'} className="verify-side__note">{n.label && <b>{n.label}: </b>}{n.text}</p>
      ))}
    </section>
  )
}

/** Nghiệm thu: đối chiếu ảnh lúc phát hiện với ảnh sau khắc phục rồi mới chọn kết quả. */
export function FindingVerifySection({ finding }: { finding?: FindingResponse }) {
  const passed = Form.useWatch<boolean | undefined>('passed')
  return (
    <>
      {finding && (
        <Image.PreviewGroup>
          <div className="verify-compare">
            <EvidenceSide title="Lúc phát hiện" time={finding.createdAt} urls={finding.evidenceUrls}
              emptyText="Không có ảnh lúc phát hiện" notes={[{ text: finding.description }]} />
            <EvidenceSide title="Sau khắc phục" time={finding.remediationSubmittedAt} urls={finding.remediationEvidenceUrls}
              emptyText="Cửa hàng không gửi ảnh"
              notes={[
                // Lỗi cũ (trước khi bỏ bước lập kế hoạch) chỉ có remediationPlan
                { text: finding.remediationNote || finding.remediationPlan },
                { label: 'Nguyên nhân', text: finding.rootCause },
                { label: 'Phòng tái diễn', text: finding.preventiveAction },
              ]} />
          </div>
        </Image.PreviewGroup>
      )}
      <FormSection>
        <Form.Item name="passed" label="Kết quả" rules={[{ required: true, message: 'Chọn Đạt hoặc Chưa đạt' }]}>
          <Radio.Group className="verify-choice">
            <Radio.Button value={true} className="verify-choice__pass"><CheckOutlined aria-hidden="true" /> Đạt</Radio.Button>
            <Radio.Button value={false} className="verify-choice__fail"><CloseOutlined aria-hidden="true" /> Chưa đạt</Radio.Button>
          </Radio.Group>
        </Form.Item>
        {passed !== undefined && (
          <p className="verify-choice__effect">
            {passed ? 'Lỗi được đóng.' : 'Lỗi trả về Cửa hàng trưởng và tính thêm 1 lần vi phạm.'}
          </p>
        )}
        <Form.Item
          name="comment"
          label={passed === false ? 'Lý do chưa đạt' : 'Nhận xét'}
          dependencies={['passed']}
          rules={[({ getFieldValue }) => ({ required: getFieldValue('passed') === false, whitespace: true, message: 'Nhập lý do chưa đạt' })]}
        >
          <Input.TextArea autoSize={{ minRows: 2, maxRows: 8 }}
            placeholder={passed === false ? 'Chỗ nào chưa đạt, cần làm lại gì' : 'Không bắt buộc'} />
        </Form.Item>
      </FormSection>
    </>
  )
}
