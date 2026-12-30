import { zodResolver } from '@hookform/resolvers/zod'
import { Button, Spin, Typography } from 'antd'
import { useEffect, useMemo, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { SheetForm } from '@/components/data-entry/SheetForm'
import { DetailDrawer } from '@/components/feedback/detail/DetailDrawer'
import { useNotify } from '@/components/feedback/useNotify'
import { TemplateCriteriaListPanel } from '@/features/criteria/components/TemplateCriteriaListPanel'
import { TemplateGroupSidebar, type TemplateGroupStat } from '@/features/criteria/components/TemplateGroupSidebar'
import type { CompanyOption } from '@/features/criteria/components/TemplateInfoBar'
import { TemplateInfoBar } from '@/features/criteria/components/TemplateInfoBar'
import type { Criterion } from '@/features/criteria/criteria.types'
import { useCriterionOptions } from '@/features/criteria/hooks/useCriteria'
import { useSaveTemplate, useTemplate, useTemplateOptions } from '@/features/criteria/hooks/useTemplates'
import { templateSchema, type TemplateFormValues } from '@/features/criteria/schemas/criteria.schema'
import { useCompanies } from '@/features/organizations/hooks/useOrganizations'
import { applyFieldErrors, getErrorMessage } from '@/lib/http'
import { nextSequentialCode } from '@/utils/auto-code'

const EMPTY: TemplateFormValues = {
  code: '',
  name: '',
  companyId: null,
  inspectionType: 'PERIODIC',
  description: '',
  criterionIds: [],
  active: true,
}

export interface TemplateFormModalProps {
  open: boolean
  templateId?: number
  /** Tạo mẫu mới với nội dung chép từ mẫu này (bỏ qua khi có templateId). */
  copyFromId?: number
  onClose: () => void
}

export function TemplateFormModal({ open, templateId, copyFromId, onClose }: TemplateFormModalProps) {
  const notify = useNotify()
  const save = useSaveTemplate()
  const detail = useTemplate(open ? (templateId ?? copyFromId) : undefined)
  const options = useCriterionOptions(open)
  const templateOptions = useTemplateOptions(open)
  const companies = useCompanies({ page: 0, size: 100, active: true }, open)
  const editing = templateId !== undefined
  const copying = !editing && copyFromId !== undefined

  const [selectedGroupId, setSelectedGroupId] = useState<number | 'ALL' | null>(null)

  const handleClose = () => {
    setSelectedGroupId(null)
    onClose()
  }

  const { control, handleSubmit, reset, setError, setValue, formState: { errors } } = useForm<TemplateFormValues>({
    resolver: zodResolver(templateSchema),
    defaultValues: EMPTY,
  })

  const autoCode = useMemo(
    () => nextSequentialCode('TPL', (templateOptions.data ?? []).map((t) => t.code), 2, '-'),
    [templateOptions.data],
  )

  useEffect(() => {
    if (!open) return
    const t = detail.data
    if ((editing || copying) && !t) return
    const normalizedType =
      t?.inspectionType?.toUpperCase() === 'SURPRISE' || t?.inspectionType?.toLowerCase().includes('đột')
        ? 'SURPRISE'
        : 'PERIODIC'
    reset(
      t
        ? {
            code: copying ? autoCode : t.code,
            name: copying ? `${t.name} (bản sao)`.slice(0, 200) : t.name,
            companyId: t.companyId ?? null,
            inspectionType: normalizedType,
            description: t.description ?? '',
            // Server không cho đưa tiêu chí đã ngưng vào mẫu mới, nên bản sao chỉ lấy tiêu chí đang áp dụng.
            criterionIds: t.criteria.filter((c) => !copying || c.active).map((c) => c.id),
            active: copying ? true : t.active,
          }
        : { ...EMPTY, code: autoCode },
    )
  }, [open, editing, copying, detail.data, autoCode, reset])

  const companyOptions = useMemo(() => {
    const list: CompanyOption[] = (companies.data?.items ?? []).map((c) => ({ value: c.id, label: `${c.code} – ${c.name}`, code: c.code, name: c.name }))
    const curCompanyId = detail.data?.companyId
    const curCompanyName = detail.data?.companyName
    if (curCompanyId && curCompanyName && !list.some((o) => o.value === curCompanyId)) {
      list.unshift({ value: curCompanyId, label: curCompanyName, name: curCompanyName })
    }
    return list
  }, [companies.data, detail.data])

  const companyId = useWatch({ control, name: 'companyId' }) ?? null
  const watchedCriterionIds = useWatch({ control, name: 'criterionIds' })
  const selectedSet = useMemo(() => new Set(watchedCriterionIds ?? []), [watchedCriterionIds])

  const all = useMemo<Criterion[]>(() => {
    const fits = (c: Criterion) => c.groupCompanyId === null || c.groupCompanyId === companyId
    const active = (options.data ?? []).filter((c) => fits(c) || selectedSet.has(c.id))
    const extra = (detail.data?.criteria ?? []).filter(
      (c) => !active.some((a) => a.id === c.id) && selectedSet.has(c.id),
    )
    return [...active, ...extra]
  }, [options.data, detail.data, companyId, selectedSet])

  const groupStats = useMemo<TemplateGroupStat[]>(() => {
    const map = new Map<number, TemplateGroupStat>()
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

  const activeGroupId: number | 'ALL' = groupStats.some((g) => g.id === selectedGroupId) ? (selectedGroupId ?? 'ALL') : 'ALL'
  const visibleGroups = useMemo(
    () => (activeGroupId === 'ALL' ? groupStats : groupStats.filter((g) => g.id === activeGroupId)),
    [activeGroupId, groupStats],
  )

  const toggleIds = (ids: readonly number[], turnOn: boolean) => {
    const next = new Set(selectedSet)
    ids.forEach((id) => (turnOn ? next.add(id) : next.delete(id)))
    setValue('criterionIds', [...next], { shouldDirty: true, shouldValidate: true })
  }

  const onSubmit = handleSubmit((v) => {
    const pos = new Map(all.map((c, i) => [c.id, i]))
    const ordered = [...v.criterionIds].sort((a, b) => (pos.get(a) ?? 0) - (pos.get(b) ?? 0))
    save.mutate(
      {
        id: templateId,
        body: {
          ...v,
          companyId: v.companyId ?? undefined,
          criterionIds: ordered,
          inspectionType: v.inspectionType || 'PERIODIC',
          description: v.description || undefined,
        },
      },
      {
        onSuccess: () => {
          notify.success(editing ? 'Đã cập nhật mẫu phiếu' : 'Đã tạo mẫu phiếu')
          handleClose()
        },
        onError: (err) => {
          if (!applyFieldErrors(err, setError)) notify.error(getErrorMessage(err))
        },
      },
    )
  })

  const loading = ((editing || copying) && detail.isLoading) || options.isLoading
  const skippedInactive = copying ? (detail.data?.criteria ?? []).filter((c) => !c.active).length : 0

  const usedGroups = groupStats.filter((g) => g.selectedCount > 0).length

  return (
    <DetailDrawer
      open={open}
      onClose={handleClose}
      maskClosable={false}
      form="wide"
      closeText="Huỷ"
      title={editing ? 'Sửa mẫu phiếu' : copying ? 'Nhân bản mẫu phiếu' : 'Thêm mẫu phiếu'}
      footerNote={
        errors.criterionIds?.message ? (
          <Typography.Text type="danger">{errors.criterionIds.message}</Typography.Text>
        ) : (
          <span className="plan-summary">
            {selectedSet.size > 0 ? <>Đã chọn <b>{selectedSet.size}</b> tiêu chí trong <b>{usedGroups}</b> nhóm</> : 'Chưa chọn tiêu chí'}
            {skippedInactive > 0 && <> · Đã bỏ {skippedInactive} tiêu chí ngưng áp dụng của mẫu gốc</>}
          </span>
        )
      }
      actions={
        <Button type="primary" loading={save.isPending} disabled={loading} onClick={() => void onSubmit()}>
          Lưu
        </Button>
      }
    >
      <Spin spinning={loading}>
        <SheetForm stacked className="template-sheet" onSubmit={() => void onSubmit()}>
          <TemplateInfoBar control={control} editing={editing} companyOptions={companyOptions} companiesLoading={companies.isLoading} />
          <div className="template-split">
            <TemplateGroupSidebar
              allCriteria={all}
              groupStats={groupStats}
              activeGroupId={activeGroupId}
              selectedCount={selectedSet.size}
              onSelectGroup={setSelectedGroupId}
              onToggleIds={toggleIds}
            />
            <TemplateCriteriaListPanel
              groups={visibleGroups}
              companyId={companyId}
              selectedSet={selectedSet}
              onToggleIds={toggleIds}
            />
          </div>
        </SheetForm>
      </Spin>
    </DetailDrawer>
  )
}
