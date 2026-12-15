import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { OFFLINE_SYNC_RETRY_MS } from '@/constants/app.constants'
import { mediaApi } from '@/features/media/api/media.api'
import {
  getQueuedMediaByInspection,
  removeOfflineMedia,
  type QueuedMedia,
} from '@/features/media/utils/offline-media-queue'
import { getErrorMessage } from '@/lib/http'

/** Ảnh vừa vào hàng đợi chưa kịp gắn vào tiêu chí: không xoá trong khoảng này. */
const PRUNE_GRACE_MS = 60_000

interface Options {
  /** id hàng đợi còn được tiêu chí nào đó dùng. Ảnh không còn ai dùng (đã bấm xoá) bị gỡ khỏi hàng đợi. */
  referencedIds?: readonly string[]
  /** id phải tải xong trước khi gửi phiếu (ảnh của tiêu chí Không đạt). Bỏ trống = mọi ảnh trong hàng đợi. */
  requiredIds?: readonly string[]
  onSynced?: (offlineId: string, criterionId: number, objectKey: string) => void
}

/**
 * Đồng bộ ảnh chụp lúc mất mạng / tải lỗi (IndexedDB) lên kho ảnh.
 * Tự thử lại khi có mạng và định kỳ; báo lỗi rõ ràng để người dùng bấm "Thử lại".
 */
export function useOfflineSync(inspectionId: number | undefined, options: Options = {}) {
  const { referencedIds, requiredIds, onSynced } = options
  const [isOnline, setIsOnline] = useState<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true)
  const [queue, setQueue] = useState<QueuedMedia[]>([])
  const [isSyncing, setIsSyncing] = useState(false)
  const [syncError, setSyncError] = useState<string | null>(null)
  const syncingRef = useRef(false)
  const onSyncedRef = useRef(onSynced)
  const referencedRef = useRef(referencedIds)
  useEffect(() => {
    onSyncedRef.current = onSynced
    referencedRef.current = referencedIds
  })

  const reload = useCallback(async () => {
    if (!inspectionId) return setQueue([])
    try {
      setQueue(await getQueuedMediaByInspection(inspectionId))
    } catch {
      setQueue([])
    }
  }, [inspectionId])

  // Gỡ ảnh không còn tiêu chí nào dùng (bấm xoá ảnh khi đang chờ tải).
  const referencedKey = referencedIds ? [...referencedIds].sort().join('|') : null
  useEffect(() => {
    let active = true
    void (async () => {
      if (inspectionId && referencedKey !== null) {
        const keep = new Set(referencedKey ? referencedKey.split('|') : [])
        const now = Date.now()
        const items = await getQueuedMediaByInspection(inspectionId).catch(() => [])
        const stale = items.filter((m) => !keep.has(m.id) && now - m.createdAt > PRUNE_GRACE_MS)
        await Promise.all(stale.map((m) => removeOfflineMedia(m.id).catch(() => undefined)))
      }
      if (active) await reload()
    })()
    return () => {
      active = false
    }
  }, [inspectionId, referencedKey, reload])

  const syncPending = useCallback(async () => {
    if (!inspectionId || !navigator.onLine || syncingRef.current) return
    syncingRef.current = true
    try {
      const items = await getQueuedMediaByInspection(inspectionId)
      setIsSyncing(true)
      for (const item of items) {
        const refs = referencedRef.current
        if (refs && !refs.includes(item.id)) continue // chưa gắn / đã bỏ: không tải
        const { uploadUrl, objectKey } = await mediaApi.presignUpload({
          contentType: item.contentType,
          sizeBytes: item.blob.size,
        })
        await mediaApi.uploadToStorage(uploadUrl, item.blob)
        await removeOfflineMedia(item.id)
        onSyncedRef.current?.(item.id, item.criterionId, objectKey)
      }
      setSyncError(null)
    } catch (e) {
      setSyncError(getErrorMessage(e))
    } finally {
      syncingRef.current = false
      setIsSyncing(false)
      await reload()
    }
  }, [inspectionId, reload])

  useEffect(() => {
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  // Có ảnh chờ + có mạng → tải ngay và thử lại định kỳ (lỗi máy chủ/kho ảnh tạm thời).
  const hasQueued = queue.length > 0
  useEffect(() => {
    if (!hasQueued || !isOnline) return
    const kick = window.setTimeout(() => void syncPending(), 0)
    const timer = window.setInterval(() => void syncPending(), OFFLINE_SYNC_RETRY_MS)
    return () => {
      window.clearTimeout(kick)
      window.clearInterval(timer)
    }
  }, [hasQueued, isOnline, syncPending])

  const pendingCount = useMemo(
    () => (requiredIds ? queue.filter((m) => requiredIds.includes(m.id)).length : queue.length),
    [queue, requiredIds]
  )

  return { isOnline, pendingCount, isSyncing, syncError: pendingCount > 0 ? syncError : null, syncPending }
}
