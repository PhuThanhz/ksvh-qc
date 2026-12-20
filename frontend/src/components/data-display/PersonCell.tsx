import { ViewableAvatar } from '@/components/data-display/ViewableAvatar'

export interface PersonCellProps {
  name: string
  avatarKey?: string | null
  subtitle?: string | null
  onClick?: () => void
}

/** Ô người trong bảng: ảnh đại diện, tên, dòng phụ. */
export function PersonCell({ name, avatarKey, subtitle, onClick }: PersonCellProps) {
  return (
    <div className="person-cell">
      <ViewableAvatar avatarKey={avatarKey} name={name} className="person-cell__avatar" />
      <div className="person-cell__text">
        <span className={onClick ? 'cell-title-link' : undefined} onClick={onClick}>{name}</span>
        {subtitle && <span className="person-cell__sub">{subtitle}</span>}
      </div>
    </div>
  )
}
