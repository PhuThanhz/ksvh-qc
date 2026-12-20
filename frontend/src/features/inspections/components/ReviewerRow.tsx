import type { ReactNode } from 'react'
import { UserAvatar } from '@/components/data-display/UserAvatar'

interface Props {
  name: string
  avatarKey?: string | null
  role: string
  /** Nội dung bên phải: ô chọn, ý kiến… */
  trailing?: ReactNode
  note?: string
}

/** Ruột một dòng người thẩm định: ảnh đại diện, tên, vai trò. Dùng chung cho xem trước, chọn người và kết quả. */
export function ReviewerRow({ name, avatarKey, role, trailing, note }: Props) {
  return (
    <>
      <UserAvatar avatarKey={avatarKey} className="reviewer-row__avatar" name={name} />
      <span className="reviewer-row__text">
        <span>{name}</span>
        <small>{role}</small>
        {note && <span className="reviewer-row__note">{note}</span>}
      </span>
      {trailing}
    </>
  )
}
