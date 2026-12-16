import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { CriterionRating } from '@/features/inspections/components/InspectionCriterionCard'
import type { ItemResult } from '@/features/inspections/inspection.types'
import { OFFLINE_KEY_PREFIX, toOfflineKey, useOfflineSync } from '@/features/media'

const DRAFT_PREFIX = 'qc_draft_ins_'
const SAVE_DEBOUNCE_MS = 350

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
  const [overrides, setOverrides] = useState<Record<number, Partial<CriterionRating>>>(() => {
    try {
      const saved = localStorage.getItem(`${DRAFT_PREFIX}${insId}`)
      return saved ? (JSON.parse(saved) as Record<number, Partial<CriterionRating>>) : {}
    } catch {
      return {}
    }
  })

  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null)
  const latestRef = useRef({ overrides, insId, status })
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

  const { isOnline, pendingCount, isSyncing, syncError, syncPending } = useOfflineSync(insId, {
    referencedIds,
    requiredIds,
    onSynced,
  })

  useEffect(() => {
    if (status === 'IN_PROGRESS' && Object.keys(overrides).length > 0) {
      const timer = window.setTimeout(() => {
        try {
          localStorage.setItem(`${DRAFT_PREFIX}${insId}`, JSON.stringify(overrides))
          setLastSavedAt(new Date())
        } catch {}
      }, SAVE_DEBOUNCE_MS)
      return () => window.clearTimeout(timer)
    } else if (status && status !== 'IN_PROGRESS' && status !== 'ASSIGNED') {
      try {
        localStorage.removeItem(`${DRAFT_PREFIX}${insId}`)
      } catch {}
    }
  }, [overrides, insId, status])

  // Flush draft immediately when leaving the page so no keystrokes are lost
  useEffect(() => {
    return () => {
      const { overrides: cur, insId: curId, status: curStatus } = latestRef.current
      if (curStatus === 'IN_PROGRESS' && Object.keys(cur).length > 0) {
        try {
          localStorage.setItem(`${DRAFT_PREFIX}${curId}`, JSON.stringify(cur))
        } catch {}
      }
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
    try {
      localStorage.removeItem(`${DRAFT_PREFIX}${insId}`)
    } catch {}
  }, [insId])

  const getRating = (it: {
    criterionId: number
    result?: ItemResult
    comment?: string
    evidenceUrls?: string
  }): CriterionRating => {
    const o = overrides[it.criterionId]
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
