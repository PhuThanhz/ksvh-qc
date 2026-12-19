import { CameraOutlined, CloseOutlined } from '@ant-design/icons'
import { Image, ProgressBar, SpinLoading } from 'antd-mobile'
import { useRef, type ChangeEvent, type CSSProperties } from 'react'
import { isVideoUrl, toMediaUrl } from '@/utils/media-url'

interface Props {
  evidenceList: string[]
  readOnly: boolean
  isBusy: boolean
  photoStep: string
  photoProgress: number
  photoError: string | null
  onCapturePhoto: (e: ChangeEvent<HTMLInputElement>) => void
  onRemovePhoto: (url: string) => void
}

/** Khu ảnh/video bằng chứng dạng lưới: ô cuối là nút chụp, mỗi ảnh có nút xoá. */
export function CriterionEvidenceSection({
  evidenceList,
  readOnly,
  isBusy,
  photoStep,
  photoProgress,
  photoError,
  onCapturePhoto,
  onRemovePhoto,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null)

  if (readOnly && evidenceList.length === 0) return null

  return (
    <div className="ios-evidence">
      <div className="ios-evidence__label">Ảnh / video bằng chứng{evidenceList.length > 0 && ` (${evidenceList.length})`}</div>
      <div className={evidenceList.length === 0 ? 'ios-evidence__grid ios-evidence__grid--empty' : 'ios-evidence__grid'}>
        {evidenceList.map((url) => (
          <div key={url} className="ios-evidence__tile">
            {isVideoUrl(url) ? (
              <video src={toMediaUrl(url)} controls playsInline style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <Image lazy src={toMediaUrl(url)} width="100%" height="100%" fit="cover" />
            )}
            {!readOnly && (
              <button type="button" aria-label="Xoá bằng chứng" className="ios-evidence__remove" onClick={() => onRemovePhoto(url)}>
                <CloseOutlined />
              </button>
            )}
          </div>
        ))}

        {!readOnly && (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => inputRef.current?.click()}
            className="ios-evidence__tile ios-evidence__add"
          >
            {isBusy ? (
              <SpinLoading style={{ '--size': '20px', '--color': '#007aff' } as CSSProperties} />
            ) : (
              <CameraOutlined style={{ fontSize: 22 }} />
            )}
            {isBusy ? (photoStep === 'uploading' ? `${photoProgress}%` : 'Đang xử lý') : evidenceList.length === 0 ? 'Chụp ảnh hoặc quay video' : 'Thêm'}
          </button>
        )}
      </div>

      {!readOnly && (
        <input
          ref={inputRef}
          type="file"
          accept="image/*,video/mp4,video/quicktime"
          capture="environment"
          hidden
          onChange={onCapturePhoto}
        />
      )}
      {photoStep === 'uploading' && (
        <ProgressBar percent={photoProgress} style={{ marginTop: 8, '--fill-color': '#007aff' } as CSSProperties} />
      )}
      {photoError && <div className="ios-evidence__error">{photoError}</div>}
    </div>
  )
}
