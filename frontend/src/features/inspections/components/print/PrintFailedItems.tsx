import type { InspectionItemResponse } from '@/features/inspections/inspection.types'
import { isVideoUrl, parseMediaUrls, toMediaUrl } from '@/utils/media-url'

/** Các tiêu chí không đạt trong biên bản in: nội dung, ghi nhận của chuyên viên và ảnh (video không in được nên chỉ ghi số lượng). */
export function PrintFailedItems({ items }: { items: InspectionItemResponse[] }) {
  return (
    <section>
      <h2>Tiêu chí không đạt{items.length > 0 && ` (${items.length})`}</h2>
      {items.length === 0 ? (
        <p>Không ghi nhận tiêu chí nào không đạt.</p>
      ) : (
        <table className="print-doc__table">
          <thead>
            <tr><th className="is-narrow">STT</th><th>Tiêu chí và ghi nhận</th><th className="is-impact">Mức ảnh hưởng</th></tr>
          </thead>
          <tbody>
            {items.map((item, i) => {
              const media = parseMediaUrls(item.evidenceUrls)
              const photos = media.filter((url) => !isVideoUrl(url))
              const videos = media.length - photos.length
              return (
                <tr key={item.id}>
                  <td className="is-narrow">{i + 1}</td>
                  <td>
                    <strong>{item.criterionName}</strong>
                    <small>{[item.criterionCode, item.groupName].filter(Boolean).join(' · ')}</small>
                    {item.findingStatus === 'DISMISSED' && <small><b>Lỗi đã được bỏ sau khiếu nại, không tính vào điểm</b></small>}
                    {item.comment && <p>{item.comment}</p>}
                    {photos.length > 0 && (
                      <div className="print-doc__photos">
                        {photos.map((url, n) => <img key={url} src={toMediaUrl(url)} alt={`Ảnh bằng chứng ${n + 1}`} />)}
                      </div>
                    )}
                    {videos > 0 && <small>Có {videos} video bằng chứng, xem trên phần mềm</small>}
                  </td>
                  <td className="is-impact">{item.baseImpact}/5</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </section>
  )
}
