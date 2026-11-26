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

const TILE_STYLE: CSSProperties = {
  position: 'relative',
  aspectRatio: '1 / 1',
  borderRadius: 'var(--radius-sm)',
  overflow: 'hidden',
  background: 'var(--app-surface-sunken)',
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
    <div style={{ marginTop: 10 }}>
      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--app-text-body)', marginBottom: 6 }}>
        Ảnh / video bằng chứng ({evidenceList.length})
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
        {evidenceList.map((url) => (
          <div key={url} style={TILE_STYLE}>
            {isVideoUrl(url) ? (
              <video src={toMediaUrl(url)} controls playsInline style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <Image lazy src={toMediaUrl(url)} width="100%" height="100%" fit="cover" />
            )}
            {!readOnly && (
              <button
                type="button"
                aria-label="Xoá bằng chứng"
                onClick={() => onRemovePhoto(url)}
                style={{
                  position: 'absolute',
                  top: 4,
                  right: 4,
                  width: 22,
                  height: 22,
                  padding: 0,
                  border: 'none',
                  borderRadius: 'var(--radius-full)',
                  background: 'rgba(15, 23, 42, 0.6)',
                  color: 'var(--app-on-dark)',
                  fontSize: 11,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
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
            style={{
              ...TILE_STYLE,
              border: '1.5px dashed var(--app-info-border)',
              background: 'var(--app-info-bg)',
              color: 'var(--app-info)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
              fontSize: 11,
              fontWeight: 600,
              fontFamily: 'inherit',
            }}
          >
            {isBusy ? (
              <SpinLoading style={{ '--size': '20px', '--color': 'var(--app-info)' } as CSSProperties} />
            ) : (
              <CameraOutlined style={{ fontSize: 20 }} />
            )}
            {isBusy ? (photoStep === 'uploading' ? `${photoProgress}%` : 'Đang xử lý') : 'Chụp / quay'}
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
        <ProgressBar percent={photoProgress} style={{ marginTop: 8, '--fill-color': 'var(--app-info)' } as CSSProperties} />
      )}
      {photoError && <div style={{ color: 'var(--app-danger)', fontSize: 12, marginTop: 6 }}>{photoError}</div>}
    </div>
  )
}
