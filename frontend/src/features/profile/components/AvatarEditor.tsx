import { CameraFilled, LoadingOutlined } from '@ant-design/icons'
import { useRef } from 'react'
import { UserAvatar } from '@/components/data-display/UserAvatar'
import { useAvatar } from '@/features/profile/hooks/useAvatar'
import type { ProfileResponse } from '@/features/profile/profile.types'
import { getErrorMessage } from '@/lib/http'
import { roleLabel } from '@/permissions'

interface Props {
  profile: ProfileResponse
  notify: { success: (message: string) => void; error: (message: string) => void }
}

/** Đầu trang hồ sơ: ảnh đại diện lớn (bấm để đổi), tên và vai trò. Dùng chung /admin và /qc. */
export function AvatarEditor({ profile, notify }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const { upload, remove, pending } = useAvatar()
  const initial = profile.fullName.trim().split(/\s+/).at(-1)?.[0]?.toUpperCase() ?? 'U'
  const onError = (error: unknown) => notify.error(getErrorMessage(error))

  return (
    <div className="avatar-editor">
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = '' // chọn lại đúng ảnh cũ vẫn nhận
          if (file) upload.mutate(file, { onSuccess: () => notify.success('Đã đổi ảnh đại diện'), onError })
        }}
      />
      <button
        type="button"
        className="avatar-editor__button"
        aria-label={profile.avatarKey ? 'Đổi ảnh đại diện' : 'Thêm ảnh đại diện'}
        disabled={pending}
        onClick={() => input.current?.click()}
      >
        <UserAvatar avatarKey={profile.avatarKey} initial={initial} className="avatar-editor__photo" />
        <span className="avatar-editor__badge" aria-hidden="true">{pending ? <LoadingOutlined /> : <CameraFilled />}</span>
      </button>
      <div className="avatar-editor__info">
        <div className="avatar-editor__name">{profile.fullName}</div>
        <div className="avatar-editor__role">{profile.roles.map(roleLabel).join(', ')}</div>
        <div className="avatar-editor__links">
          <button type="button" disabled={pending} onClick={() => input.current?.click()}>
            {profile.avatarKey ? 'Đổi ảnh' : 'Thêm ảnh'}
          </button>
          {profile.avatarKey && (
            <button
              type="button"
              className="avatar-editor__remove"
              disabled={pending}
              onClick={() => remove.mutate(undefined, { onSuccess: () => notify.success('Đã gỡ ảnh đại diện'), onError })}
            >
              Gỡ ảnh
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
