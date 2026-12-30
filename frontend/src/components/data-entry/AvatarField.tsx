import { CameraFilled, LoadingOutlined } from '@ant-design/icons'
import { useRef, useState } from 'react'
import { UserAvatar } from '@/components/data-display/UserAvatar'
import { ViewableAvatar } from '@/components/data-display/ViewableAvatar'
import { useNotify } from '@/components/feedback/useNotify'
import { getErrorMessage } from '@/lib/http'
import { toAvatarBlob } from '@/utils/avatar-image'

/** Thay đổi ảnh đang chờ bấm Lưu; null = giữ nguyên. */
export type AvatarDraft = { type: 'set'; image: Blob; previewUrl: string } | { type: 'remove' } | null

export interface AvatarFieldProps {
  name: string
  /** Dòng nhỏ dưới tên (mã nhân viên, tên đăng nhập…). */
  caption?: string
  /** Ảnh đang lưu ở server. */
  avatarKey?: string | null
  draft: AvatarDraft
  onChange: (draft: AvatarDraft) => void
  /** Không tải ảnh được thì chỉ hiện hình, kèm lý do. */
  disabledReason?: string
}

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('Không đọc được ảnh này'))
    reader.readAsDataURL(blob)
  })
}

/** Đầu form người dùng / nhân viên: ảnh đại diện (bấm để xem lớn, nút máy ảnh để chọn), tên. Ảnh chỉ tải lên khi bấm Lưu. */
export function AvatarField({ name, caption, avatarKey, draft, onChange, disabledReason }: AvatarFieldProps) {
  const notify = useNotify()
  const input = useRef<HTMLInputElement>(null)
  const [reading, setReading] = useState(false)
  const locked = Boolean(disabledReason)
  const previewUrl = !locked && draft?.type === 'set' ? draft.previewUrl : undefined
  const savedKey = draft?.type === 'remove' ? null : avatarKey
  const hasPhoto = Boolean(previewUrl ?? savedKey)

  const onPick = async (file: File) => {
    setReading(true)
    try {
      const image = await toAvatarBlob(file)
      onChange({ type: 'set', image, previewUrl: await toDataUrl(image) })
    } catch (err) {
      notify.error(getErrorMessage(err))
    } finally {
      setReading(false)
    }
  }

  return (
    <div className="avatar-editor avatar-field">
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = '' // chọn lại đúng ảnh cũ vẫn nhận
          if (file) void onPick(file)
        }}
      />
      <div className="avatar-editor__frame">
        {name || hasPhoto || locked ? (
          <ViewableAvatar previewUrl={previewUrl} avatarKey={savedKey} name={name} className="avatar-editor__photo" />
        ) : (
          // Chưa có gì để xem: bấm vào hình là chọn ảnh luôn
          <button type="button" className="avatar-view__button" aria-label="Chọn ảnh đại diện" onClick={() => input.current?.click()}>
            <UserAvatar className="avatar-editor__photo" />
          </button>
        )}
        {!locked && (
          <button
            type="button"
            className="avatar-editor__badge"
            aria-label={hasPhoto ? 'Đổi ảnh đại diện' : 'Thêm ảnh đại diện'}
            disabled={reading}
            onClick={() => input.current?.click()}
          >
            {reading ? <LoadingOutlined /> : <CameraFilled />}
          </button>
        )}
      </div>
      <div className="avatar-editor__info">
        <div className="avatar-editor__name">{name || 'Ảnh đại diện'}</div>
        {caption && <div className="avatar-editor__role">{caption}</div>}
        {locked ? <div className="avatar-field__note">{disabledReason}</div> : (
          <div className="avatar-editor__links">
            <button type="button" disabled={reading} onClick={() => input.current?.click()}>
              {hasPhoto ? 'Đổi ảnh' : 'Thêm ảnh'}
            </button>
            {hasPhoto && (
              <button type="button" className="avatar-editor__remove" disabled={reading} onClick={() => onChange(avatarKey ? { type: 'remove' } : null)}>
                Gỡ ảnh
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
