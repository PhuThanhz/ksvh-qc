import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { AvatarDraft } from '@/components/data-entry/AvatarField'
import { useSessionStore } from '@/features/auth'
import { saveAvatarDraft } from '@/features/media'
import { usersApi } from '@/features/users/api/users.api'
import { userKeys } from '@/features/users/api/users.keys'
import type { Id } from '@/types/common.types'

/** Lưu ảnh đại diện quản trị chọn cho một tài khoản (gọi sau khi đã lưu form). Không đổi ảnh thì bỏ qua. */
export function useSaveUserAvatar() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ userId, draft }: { userId: Id; draft: AvatarDraft }) =>
      saveAvatarDraft(draft, {
        presign: (body) => usersApi.presignAvatar(userId, body),
        update: (objectKey) => usersApi.updateAvatar(userId, objectKey),
        remove: () => usersApi.removeAvatar(userId),
      }),
    onSuccess: (user) => {
      if (!user) return
      // Tự đổi ảnh của chính mình: thanh bên hiện ảnh mới ngay
      const session = useSessionStore.getState()
      if (session.user?.id === user.id) session.setAvatarKey(user.avatarKey)
      return Promise.all([
        qc.invalidateQueries({ queryKey: userKeys.all }),
        qc.invalidateQueries({ queryKey: ['employees'] }), // hồ sơ nhân sự hiện ảnh của tài khoản liên kết
      ])
    },
  })
}
