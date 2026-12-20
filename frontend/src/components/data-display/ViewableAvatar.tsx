import { Modal } from 'antd'
import { useState } from 'react'
import { UserAvatar, type UserAvatarProps } from '@/components/data-display/UserAvatar'

/** Ảnh đại diện bấm vào để xem lớn. Không có ảnh lẫn tên thì chỉ hiện biểu tượng, không bấm được. */
export function ViewableAvatar(props: UserAvatarProps) {
  const { name, avatarKey, previewUrl } = props
  const [open, setOpen] = useState(false)
  const [opened, setOpened] = useState(false)
  if (!name && !avatarKey && !previewUrl) return <UserAvatar {...props} />

  return (
    // Chặn lan sự kiện: avatar có thể nằm trong thẻ bấm được, kể cả khi bấm đóng hộp xem ảnh
    <span className="avatar-view" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        className="avatar-view__button"
        aria-label={name ? `Xem ảnh đại diện của ${name}` : 'Xem ảnh đại diện'}
        onClick={() => {
          setOpened(true)
          setOpen(true)
        }}
      >
        <UserAvatar {...props} />
      </button>
      {opened && (
        <Modal open={open} onCancel={() => setOpen(false)} footer={null} centered width={380} className="avatar-viewer" destroyOnHidden>
          <UserAvatar {...props} className="avatar-viewer__photo" />
          {name && <div className="avatar-viewer__name">{name}</div>}
        </Modal>
      )}
    </span>
  )
}
