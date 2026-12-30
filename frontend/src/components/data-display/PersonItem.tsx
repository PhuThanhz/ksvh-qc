import type { ReactNode } from 'react'
import { ViewableAvatar } from '@/components/data-display/ViewableAvatar'

interface Props {
  role: string
  /** Trống = chưa có ai đảm nhận. */
  name?: string | null
  avatarKey?: string | null
  note?: ReactNode
}

/** Một người phụ trách: ảnh đại diện (chưa có ảnh thì hình người vẽ sẵn), vai trò và tên. */
export function PersonItem({ role, name, avatarKey, note }: Props) {
  return (
    <div className="person-item">
      <ViewableAvatar avatarKey={name ? avatarKey : null} name={name} className="person-item__avatar" />
      <div className="person-item__text">
        <div className="person-item__role">{role}</div>
        <div className={name ? 'person-item__name' : 'person-item__name person-item__name--empty'}>{name || 'Chưa gán'}</div>
        {note && <div className="person-item__role">{note}</div>}
      </div>
    </div>
  )
}
