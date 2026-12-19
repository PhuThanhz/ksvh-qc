import { Image } from 'antd-mobile'
import { toMediaUrl } from '@/utils/media-url'

interface Props {
  findingId?: number
  findingDescription?: string
  findingEvidenceUrls?: string
  remediationPlan?: string
  remediationEvidenceUrls?: string
}

export function FindingRemediationInfo({
  findingId,
  findingDescription,
  findingEvidenceUrls,
  remediationPlan,
  remediationEvidenceUrls,
}: Props) {
  if (!findingId) return null

  const findingImages = findingEvidenceUrls ? findingEvidenceUrls.split(',').map((u) => u.trim()).filter(Boolean) : []
  const remediationImages = remediationEvidenceUrls
    ? remediationEvidenceUrls.split(',').map((u) => u.trim()).filter(Boolean)
    : []

  return (
    <div className="ios-remedy">
      <div className="ios-remedy__title">Nghiệm thu lỗi #{findingId}</div>
      {findingDescription && <RemedyBlock label="Lỗi ban đầu" text={findingDescription} images={findingImages} />}
      {remediationPlan && <RemedyBlock label="Nhà hàng đã khắc phục" text={remediationPlan} images={remediationImages} />}
    </div>
  )
}

function RemedyBlock({ label, text, images }: { label: string; text: string; images: string[] }) {
  return (
    <div className="ios-remedy__block">
      <div className="ios-remedy__label">{label}</div>
      <div>{text}</div>
      {images.length > 0 && (
        <div className="ios-remedy__images">
          {images.map((u) => (
            <Image key={u} lazy src={toMediaUrl(u)} width={56} height={56} fit="cover" style={{ borderRadius: 8 }} />
          ))}
        </div>
      )}
    </div>
  )
}
