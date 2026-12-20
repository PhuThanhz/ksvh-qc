import { UserOutlined } from '@ant-design/icons'
import { useState } from 'react'
import { PersonIllustration } from '@/components/data-display/PersonIllustration'
import { toMediaUrl } from '@/utils/media-url'

export interface UserAvatarProps {
  /** Object key ảnh đại diện người dùng tự tải lên; trống thì hiện hình người vẽ sẵn theo tên. */
  avatarKey?: string | null
  /** Ảnh vừa chọn, chưa lưu (data URL); ưu tiên hơn avatarKey. */
  previewUrl?: string
  /** Trống = chưa có ai đảm nhận → hiện biểu tượng người. */
  name?: string | null
  /** Class của từng chỗ dùng, quyết định kích thước. */
  className: string
}

/** Ảnh đại diện tròn dùng chung. Chưa có ảnh hoặc ảnh tải lỗi thì tự về hình người vẽ sẵn. */
export function UserAvatar({ avatarKey, previewUrl, name, className }: UserAvatarProps) {
  const [failedKey, setFailedKey] = useState<string | null>(null)
  const showImage = Boolean(avatarKey) && avatarKey !== failedKey

  return (
    <span className={`user-avatar ${className}`} aria-hidden="true">
      {previewUrl ? <img src={previewUrl} alt="" />
        : showImage ? <img src={toMediaUrl(avatarKey)} alt="" onError={() => setFailedKey(avatarKey ?? null)} />
        : name ? <PersonIllustration name={name} />
        : <UserOutlined />}
    </span>
  )
}
