import type { AvatarDraft } from '@/components/data-entry/AvatarField'
import { mediaApi } from '@/features/media/api/media.api'
import type { components } from '@/types/api.generated'

type Schemas = components['schemas']
export type AvatarUploadPayload = Schemas['AvatarUploadRequest']
export type AvatarUpload = Schemas['AvatarUpload']

export interface AvatarEndpoints<T> {
  presign: (body: AvatarUploadPayload) => Promise<AvatarUpload>
  update: (objectKey: string) => Promise<T>
  remove: () => Promise<T>
}

/** Lưu ảnh đang chờ trong form: xin link, tải thẳng lên kho ảnh rồi gắn vào hồ sơ; hoặc gỡ ảnh. Không đổi gì → null. */
export async function saveAvatarDraft<T>(draft: AvatarDraft, endpoints: AvatarEndpoints<T>): Promise<T | null> {
  if (!draft) return null
  if (draft.type === 'remove') return endpoints.remove()
  const { uploadUrl, objectKey } = await endpoints.presign({ contentType: draft.image.type, sizeBytes: draft.image.size })
  await mediaApi.uploadToStorage(uploadUrl, draft.image)
  return endpoints.update(objectKey)
}
