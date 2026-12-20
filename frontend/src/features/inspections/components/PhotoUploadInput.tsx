import { CameraOutlined, CloseOutlined, LoadingOutlined } from '@ant-design/icons'
import { parseMediaUrls, toMediaUrl } from '@/utils/media-url'

interface Props {
  /** Các khoá ảnh đã tải, ngăn nhau bằng dấu phẩy (Form.Item tự truyền). */
  value?: string
  onChange?: (value: string | undefined) => void
  loading: boolean
  onSelect: () => void
}

/** Ô ảnh bằng chứng trong form: xem trước ảnh đã tải, bỏ ảnh và thêm ảnh. Chỉ nhận ảnh tải qua ứng dụng. */
export function PhotoUploadInput({ value, onChange, loading, onSelect }: Props) {
  const keys = parseMediaUrls(value)
  return (
    <div className="photo-upload">
      {keys.map((key, i) => (
        <div key={key} className="photo-upload__tile">
          <img src={toMediaUrl(key)} alt={`Ảnh bằng chứng ${i + 1}`} />
          <button type="button" className="photo-upload__remove" aria-label={`Bỏ ảnh ${i + 1}`}
            onClick={() => onChange?.(keys.filter((k) => k !== key).join(', ') || undefined)}>
            <CloseOutlined aria-hidden="true" />
          </button>
        </div>
      ))}
      <button type="button" className={keys.length ? 'photo-upload__tile photo-upload__add' : 'photo-upload__add photo-upload__add--wide'}
        disabled={loading} onClick={onSelect}>
        {loading ? <LoadingOutlined aria-hidden="true" /> : <CameraOutlined aria-hidden="true" />}
        <span>{loading ? 'Đang tải' : keys.length ? 'Thêm' : 'Thêm ảnh'}</span>
      </button>
    </div>
  )
}
