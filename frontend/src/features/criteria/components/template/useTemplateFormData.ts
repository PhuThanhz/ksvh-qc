import { useEffect, useMemo, useState } from 'react'
import type { UseFormReset } from 'react-hook-form'
import type { GroupStat } from '@/features/criteria/components/template/TemplateGroupSelector'
import type { Criterion } from '@/features/criteria/criteria.types'
import { useCriterionOptions } from '@/features/criteria/hooks/useCriteria'
import { useTemplate, useTemplateOptions } from '@/features/criteria/hooks/useTemplates'
import type { TemplateFormValues } from '@/features/criteria/schemas/criteria.schema'
import { useCompanies } from '@/features/organizations/hooks/useOrganizations'
import { nextSequentialCode } from '@/utils/auto-code'

export const EMPTY_IDS: readonly number[] = []

export const EMPTY_FORM: TemplateFormValues = {
  code: '',
  name: '',
  companyId: null,
  inspectionType: 'PERIODIC',
  description: '',
  criterionIds: [],
  active: true,
}

export interface UseTemplateFormDataProps {
  open: boolean
  templateId?: number
  companyId: number | null
  selectedIds: readonly number[]
  reset: UseFormReset<TemplateFormValues>
}

export function useTemplateFormData({
  open,
  templateId,
  companyId,
  selectedIds,
  reset,
}: UseTemplateFormDataProps) {
  const editing = templateId !== undefined
  const detail = useTemplate(open ? templateId : undefined)
  const options = useCriterionOptions(open)
  const templateOptions = useTemplateOptions(open)
  const companies = useCompanies({ page: 0, size: 100, active: true })

  const [userGroupId, setUserGroupId] = useState<number | 'ALL' | null>(null)
  const [keyword, setKeyword] = useState('')
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'SELECTED' | 'UNSELECTED'>('ALL')
  const [impactFilter, setImpactFilter] = useState<number | 'ALL'>('ALL')

  const autoCode = useMemo(() => {
    const existingCodes = (templateOptions.data ?? []).map((t) => t.code)
    return nextSequentialCode('TPL', existingCodes, 2, '-')
  }, [templateOptions.data])

  useEffect(() => {
    if (!open) return
    const t = detail.data
    if (editing && !t) return
    reset(
      t
        ? {
            code: t.code,
            name: t.name,
            companyId: t.companyId ?? null,
            inspectionType:
              t.inspectionType?.toUpperCase() === 'SURPRISE' || t.inspectionType?.toLowerCase().includes('đột')
                ? 'SURPRISE'
                : 'PERIODIC',
            description: t.description ?? '',
            criterionIds: t.criteria.map((c) => c.id),
            active: t.active,
          }
        : { ...EMPTY_FORM, code: autoCode },
    )
  }, [open, editing, detail.data, autoCode, reset])

  const companyOptions = useMemo(() => {
    const list = (companies.data?.items ?? []).map((c) => ({ value: c.id, label: `${c.code} – ${c.name}` }))
    const curCompanyId = detail.data?.companyId
    const curCompanyName = detail.data?.companyName
    if (curCompanyId && curCompanyName && !list.some((o) => o.value === curCompanyId)) {
      list.unshift({ value: curCompanyId, label: curCompanyName })
    }
    return list
  }, [companies.data, detail.data])

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds])

  const all = useMemo<Criterion[]>(() => {
    const fits = (c: Criterion) => c.groupCompanyId === null || c.groupCompanyId === companyId
    const active = (options.data ?? []).filter((c) => fits(c) || selectedSet.has(c.id))
    const extra = (detail.data?.criteria ?? []).filter(
      (c) => !active.some((a) => a.id === c.id) && selectedSet.has(c.id),
    )
    return [...active, ...extra]
  }, [options.data, detail.data, companyId, selectedSet])

  const allIds = useMemo(() => all.map((c) => c.id), [all])

  const groupStats = useMemo<GroupStat[]>(() => {
    const map = new Map<number, GroupStat>()
    for (const c of all) {
      const gId = c.groupId ?? 0
      const gName = c.groupName ?? 'Nhóm khác'
      let cur = map.get(gId)
      if (!cur) {
        cur = { id: gId, name: gName, items: [], selectedCount: 0 }
        map.set(gId, cur)
      }
      cur.items.push(c)
      if (selectedSet.has(c.id)) cur.selectedCount += 1
    }
    return Array.from(map.values())
  }, [all, selectedSet])

  const activeGroupId = userGroupId ?? (groupStats[0]?.id ?? 'ALL')
  const currentGroup = useMemo(
    () => (activeGroupId === 'ALL' ? undefined : groupStats.find((g) => g.id === activeGroupId)),
    [activeGroupId, groupStats],
  )

  const displayedCriteria = useMemo(() => {
    const q = keyword.trim().toLowerCase()
    const baseList = activeGroupId === 'ALL' ? all : (currentGroup?.items ?? [])
    return baseList.filter((c) => {
      const isSelected = selectedSet.has(c.id)
      if (statusFilter === 'SELECTED' && !isSelected) return false
      if (statusFilter === 'UNSELECTED' && isSelected) return false
      if (impactFilter !== 'ALL' && c.baseImpact !== impactFilter) return false
      if (q) {
        if (
          !c.code.toLowerCase().includes(q) &&
          !c.name.toLowerCase().includes(q) &&
          !(c.groupName ?? '').toLowerCase().includes(q) &&
          !(c.checkMethod ?? '').toLowerCase().includes(q)
        ) {
          return false
        }
      }
      return true
    })
  }, [all, activeGroupId, currentGroup, statusFilter, impactFilter, keyword, selectedSet])

  const resetFilters = () => {
    setKeyword('')
    setStatusFilter('ALL')
    setImpactFilter('ALL')
    setUserGroupId(null)
  }

  const loading = (editing && detail.isLoading) || options.isLoading

  return {
    editing,
    detail,
    companies,
    companyOptions,
    selectedSet,
    all,
    allIds,
    groupStats,
    activeGroupId,
    currentGroup,
    displayedCriteria,
    keyword,
    setKeyword,
    statusFilter,
    setStatusFilter,
    impactFilter,
    setImpactFilter,
    setUserGroupId,
    resetFilters,
    loading,
  }
}
