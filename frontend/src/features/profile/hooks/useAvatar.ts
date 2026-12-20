import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useSessionStore } from '@/features/auth'
import { mediaApi } from '@/features/media'
import { profileApi } from '@/features/profile/api/profile.api'
import { profileKeys } from '@/features/profile/api/profile.keys'
import type { ProfileResponse } from '@/features/profile/profile.types'
import { toAvatarBlob } from '@/features/profile/utils/avatar-image'

/** Đổi/gỡ ảnh đại diện. Xong thì cập nhật hồ sơ và phiên để mọi chỗ hiện ảnh mới ngay. */
export function useAvatar() {
  const queryClient = useQueryClient()
  const onSuccess = (profile: ProfileResponse) => {
    queryClient.setQueryData(profileKeys.detail(), profile)
    useSessionStore.getState().setAvatarKey(profile.avatarKey)
  }

  const upload = useMutation({
    mutationFn: async (file: File) => {
      const image = await toAvatarBlob(file)
      const { uploadUrl, objectKey } = await profileApi.presignAvatar({ contentType: image.type, sizeBytes: image.size })
      await mediaApi.uploadToStorage(uploadUrl, image)
      return profileApi.updateAvatar({ objectKey })
    },
    onSuccess,
  })
  const remove = useMutation({ mutationFn: profileApi.removeAvatar, onSuccess })

  return { upload, remove, pending: upload.isPending || remove.isPending }
}
