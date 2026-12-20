export { saveAvatarDraft, type AvatarUpload, type AvatarUploadPayload } from '@/features/media/utils/save-avatar-draft'
export { mediaApi } from '@/features/media/api/media.api'
export { usePhotoCapture } from '@/features/media/hooks/usePhotoCapture'
export type { CapturedPhoto, PhotoStep } from '@/features/media/hooks/usePhotoCapture'
export { useOfflineSync } from '@/features/media/hooks/useOfflineSync'
export {
  clearQueuedMedia,
  countQueuedMedia,
  OFFLINE_KEY_PREFIX,
  toOfflineKey,
} from '@/features/media/utils/offline-media-queue'
