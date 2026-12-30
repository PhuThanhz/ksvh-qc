import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { CriterionRating } from '@/features/inspections/components/InspectionCriterionCard'
import type { ItemResult } from '@/features/inspections/inspection.types'
import { OFFLINE_KEY_PREFIX, toOfflineKey, useOfflineSync } from '@/features/media'

const DRAFT_PREFIX = 'qc_draft_ins_'
const DRAFT_TS_SUFFIX = '_ts'
const SAVE_DEBOUNCE_MS = 350

function readPersistedDraft(insId: number): { overrides: Record<number, Partial<CriterionRating>>; savedAt: Date | null } {
  try {
    const raw = localStorage.getItem(`${DRAFT_PREFIX}${insId}`)
    if (!raw) return { overrides: {}, savedAt: null }
    const overrides = JSON.parse(raw) as Record<number, Partial<CriterionRating>>
    const tsRaw = localStorage.getItem(`${DRAFT_PREFIX}${insId}${DRAFT_TS_SUFFIX}`)
    const ts = tsRaw ? Number(tsRaw) : NaN
    return { overrides: overrides ?? {}, savedAt: Number.isFinite(ts) ? new Date(ts) : null }
  } catch {
    return { overrides: {}, savedAt: null }
  }
}

function writePersistedDraft(insId: number, overrides: Record<number, Partial<CriterionRating>>): Date | null {
  try {
    const now = Date.now()
    localStorage.setItem(`${DRAFT_PREFIX}${insId}`, JSON.stringify(overrides))
    localStorage.setItem(`${DRAFT_PREFIX}${insId}${DRAFT_TS_SUFFIX}`, String(now))
    return new Date(now)
  } catch {
    return null
  }
}

function removePersistedDraft(insId: number) {
  try {
    localStorage.removeItem(`${DRAFT_PREFIX}${insId}`)
    localStorage.removeItem(`${DRAFT_PREFIX}${insId}${DRAFT_TS_SUFFIX}`)
  } catch {}
}

const splitEvidence = (urls?: string) =>
  (urls ?? '')
    .split(',')
    .map((u) => u.trim())
    .filter(Boolean)

const offlineIdsOf = (urls?: string) =>
  splitEvidence(urls)
    .filter((u) => u.startsWith(OFFLINE_KEY_PREFIX))
    .map((u) => u.slice(OFFLINE_KEY_PREFIX.length))

export function useInspectionDraft(insId: number, status?: string) {
  const initialDraft = useMemo(() => readPersistedDraft(insId), [insId])
  const [overrides, setOverrides] = useState<Record<number, Partial<CriterionRating>>>(initialDraft.overrides)

  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(initialDraft.savedAt)
  const latestRef = useRef({ overrides, insId, status })
  // Đã xoá nháp (nộp thành công): không ghi lại vào localStorage nữa, kể cả lúc unmount ngay sau khi navigate,
  // khi status trong ref vẫn còn IN_PROGRESS vì query phiếu chưa kịp tải lại.
  const clearedRef = useRef(false)
  useEffect(() => {
    clearedRef.current = false
  }, [insId])
  useEffect(() => {
    latestRef.current = { overrides, insId, status }
  }, [overrides, insId, status])

  // Ảnh ngoại tuyến còn được dùng (mọi tiêu chí) và bắt buộc phải tải xong (tiêu chí Không đạt).
  const { referencedIds, requiredIds } = useMemo(() => {
    const referenced: string[] = []
    const required: string[] = []
    for (const o of Object.values(overrides)) {
      const ids = offlineIdsOf(o.evidenceUrls)
      referenced.push(...ids)
      if (o.result === 'FAIL') required.push(...ids)
    }
    return { referencedIds: referenced, requiredIds: required }
  }, [overrides])

  const onSynced = useCallback((offlineId: string, critId: number, newKey: string) => {
    const oldKey = toOfflineKey(offlineId)
    setOverrides((prev) => {
      const updated = splitEvidence(prev[critId]?.evidenceUrls)
        .map((u) => (u === oldKey ? newKey : u))
        .join(', ')
      return { ...prev, [critId]: { ...prev[critId], evidenceUrls: updated } }
    })
  }, [])

  const editingId = status === 'IN_PROGRESS' ? insId : undefined
  const { isOnline, pendingCount, isSyncing, syncError, syncPending } = useOfflineSync(editingId, {
    referencedIds,
    requiredIds,
    onSynced,
  })

  useEffect(() => {
    if (status === 'IN_PROGRESS' && Object.keys(overrides).length > 0) {
      if (clearedRef.current) return
      const timer = window.setTimeout(() => {
        if (clearedRef.current) return
        const saved = writePersistedDraft(insId, overrides)
        if (saved) setLastSavedAt(saved)
      }, SAVE_DEBOUNCE_MS)
      return () => window.clearTimeout(timer)
    } else if (status && status !== 'IN_PROGRESS' && status !== 'ASSIGNED') {
      removePersistedDraft(insId)
    }
  }, [overrides, insId, status])

  // Lưu ngay khi rời màn chấm hoặc chuyển ứng dụng, kể cả khi chưa hết thời gian debounce.
  useEffect(() => {
    const flushNow = () => {
      const { overrides: cur, insId: curId, status: curStatus } = latestRef.current
      if (!clearedRef.current && curStatus === 'IN_PROGRESS' && Object.keys(cur).length > 0) {
        writePersistedDraft(curId, cur)
      }
    }
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') flushNow()
    }
    window.addEventListener('pagehide', flushNow)
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      window.removeEventListener('pagehide', flushNow)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      flushNow()
    }
  }, [])

  const setCriterionResult = useCallback((critId: number, result: ItemResult) => {
    setOverrides((prev) => ({ ...prev, [critId]: { ...prev[critId], result } }))
  }, [])

  const setCriterionComment = useCallback((critId: number, comment: string) => {
    setOverrides((prev) => ({ ...prev, [critId]: { ...prev[critId], comment } }))
  }, [])

  const setCriterionEvidence = useCallback((critId: number, evidenceUrls: string) => {
    setOverrides((prev) => ({ ...prev, [critId]: { ...prev[critId], evidenceUrls } }))
  }, [])

  const clearDraft = useCallback(() => {
    clearedRef.current = true
    removePersistedDraft(insId)
  }, [insId])

  const getRating = (it: {
    criterionId: number
    result?: ItemResult
    comment?: string
    evidenceUrls?: string
  }): CriterionRating => {
    const o = status === 'IN_PROGRESS' ? overrides[it.criterionId] : undefined
    return {
      result: o?.result ?? it.result ?? 'UNRATED',
      comment: o?.comment ?? it.comment ?? '',
      evidenceUrls: o?.evidenceUrls ?? it.evidenceUrls ?? '',
    }
  }

  return {
    overrides,
    setOverrides,
    isOnline,
    pendingCount,
    isSyncing,
    syncError,
    syncPending,
    lastSavedAt,
    setCriterionResult,
    setCriterionComment,
    setCriterionEvidence,
    clearDraft,
    getRating,
  }
}
