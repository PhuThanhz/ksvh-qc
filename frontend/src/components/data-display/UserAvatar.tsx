import { useState } from 'react'
import { toMediaUrl } from '@/utils/media-url'

interface UserAvatarProps {
  /** Object key ảnh đại diện; trống thì hiện chữ cái đầu. */
  avatarKey?: string | null
  initial: string
  /** Class của từng chỗ dùng, quyết định kích thước và màu nền khi chưa có ảnh. */
  className: string
}

/** Ảnh đại diện tròn dùng chung. Chưa có ảnh hoặc ảnh tải lỗi thì tự về chữ cái đầu của tên. */
export function UserAvatar({ avatarKey, initial, className }: UserAvatarProps) {
  const [failedKey, setFailedKey] = useState<string | null>(null)
  const showImage = Boolean(avatarKey) && avatarKey !== failedKey

  return (
    <span className={`user-avatar ${className}`} aria-hidden="true">
      {showImage ? <img src={toMediaUrl(avatarKey)} alt="" onError={() => setFailedKey(avatarKey ?? null)} /> : initial}
    </span>
  )
}
