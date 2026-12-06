import { CloseOutlined, FileDoneOutlined } from '@ant-design/icons'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, Drawer, Flex, Form, Spin, Tag, Typography } from 'antd'
import { useEffect, useMemo, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useNotify } from '@/components/feedback/useNotify'
import { TemplateCriteriaListPanel } from '@/features/criteria/components/TemplateCriteriaListPanel'
import { TemplateGroupSidebar, type TemplateGroupStat } from '@/features/criteria/components/TemplateGroupSidebar'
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
  onClose: () => void
}

export function TemplateFormModal({ open, templateId, onClose }: TemplateFormModalProps) {
  const notify = useNotify()
  const save = useSaveTemplate()
  const detail = useTemplate(open ? templateId : undefined)
  const options = useCriterionOptions(open)
  const templateOptions = useTemplateOptions(open)
  const companies = useCompanies({ page: 0, size: 100, active: true })
  const editing = templateId !== undefined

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
    if (editing && !t) return
    const normalizedType =
      t?.inspectionType?.toUpperCase() === 'SURPRISE' || t?.inspectionType?.toLowerCase().includes('đột')
        ? 'SURPRISE'
        : 'PERIODIC'
    reset(
      t
        ? {
            code: t.code,
            name: t.name,
            companyId: t.companyId ?? null,
            inspectionType: normalizedType,
            description: t.description ?? '',
            criterionIds: t.criteria.map((c) => c.id),
            active: t.active,
          }
        : { ...EMPTY, code: autoCode },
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

  const activeGroupId: number | 'ALL' = selectedGroupId ?? groupStats[0]?.id ?? 'ALL'
  const currentGroup = useMemo(
    () => (activeGroupId === 'ALL' ? undefined : groupStats.find((g) => g.id === activeGroupId)),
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

  const loading = (editing && detail.isLoading) || options.isLoading

  return (
    <Drawer
      open={open}
      onClose={handleClose}
      placement="bottom"
      size="calc(100vh / var(--app-zoom) - 24px)"
      closable={false}
      destroyOnHidden
      rootClassName="detail-drawer"
      styles={{ body: { padding: '20px 28px', overflow: 'hidden', background: 'transparent' } }}
      title={
        <Flex align="center" justify="space-between" wrap gap={10}>
          <Flex align="center" gap={10} style={{ flex: '1 1 200px', minWidth: 0 }}>
            <span className="detail-drawer__icon" style={{ background: '#eff6ff', color: '#2563eb', flexShrink: 0 }}>
              <FileDoneOutlined />
            </span>
            <div style={{ minWidth: 0 }}>
              <Typography.Title level={5} className="detail-drawer__title" style={{ margin: 0 }}>
                {editing ? `Chỉnh sửa mẫu phiếu: ${detail.data?.name ?? ''}` : 'Tạo mẫu phiếu kiểm tra'}
              </Typography.Title>
              <div className="detail-drawer__subtitle responsive-hide-mobile">
                Bước 1: Chọn nhóm tiêu chí bên trái → Bước 2: Tích chọn tiêu chí (hoặc chọn tất cả) bên phải
              </div>
            </div>
          </Flex>
          <Flex align="center" gap={8} wrap>
            <Tag
              color={selectedSet.size > 0 ? 'blue' : 'default'}
              style={{ margin: 0, padding: '3px 10px', borderRadius: 999, fontSize: 12.5, fontWeight: 600 }}
            >
              Đã chọn: {selectedSet.size} / {all.length}
            </Tag>
            {selectedSet.size < all.length && (
              <Button size="small" onClick={() => toggleIds(all.map((c) => c.id), true)}>
                Chọn hết ({all.length})
              </Button>
            )}
            {selectedSet.size > 0 && (
              <Button size="small" danger type="text" onClick={() => toggleIds(all.map((c) => c.id), false)}>
                Bỏ chọn
              </Button>
            )}
          </Flex>
        </Flex>
      }
      drawerRender={(node) => (
        <>
          <button type="button" className="detail-drawer__close" aria-label="Đóng" onClick={handleClose}>
            <CloseOutlined />
          </button>
          {node}
        </>
      )}
      footer={
        <Flex align="center" justify="space-between" gap={12} wrap>
          <div>
            {errors.criterionIds?.message ? (
              <Typography.Text type="danger" style={{ fontSize: 13, fontWeight: 600 }}>
                {errors.criterionIds.message}
              </Typography.Text>
            ) : (
              <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                {selectedSet.size === 0
                  ? 'Chưa chọn tiêu chí nào cho mẫu phiếu'
                  : `Đã chọn ${selectedSet.size} tiêu chí thuộc ${groupStats.filter((g) => g.selectedCount > 0).length}/${groupStats.length} nhóm tiêu chí`}
              </Typography.Text>
            )}
          </div>
          <Flex gap={8}>
            <Button onClick={handleClose}>Huỷ</Button>
            <Button type="primary" loading={save.isPending} disabled={loading} onClick={() => void onSubmit()}>
              {editing ? 'Lưu thay đổi' : 'Tạo mẫu phiếu'}
            </Button>
          </Flex>
        </Flex>
      }
    >
      <Spin spinning={loading}>
        <Form layout="vertical" onFinish={() => void onSubmit()}>
          <button type="submit" hidden />
          <Flex vertical gap={16} className="responsive-template-shell">
            <TemplateInfoBar control={control} editing={editing} companyOptions={companyOptions} companiesLoading={companies.isLoading} />
            <div className="responsive-split">
              <TemplateGroupSidebar
                allCriteria={all}
                groupStats={groupStats}
                activeGroupId={activeGroupId}
                selectedCount={selectedSet.size}
                onSelectGroup={setSelectedGroupId}
                onToggleIds={toggleIds}
              />
              <TemplateCriteriaListPanel
                allCriteria={all}
                activeGroupId={activeGroupId}
                currentGroup={currentGroup}
                companyId={companyId}
                selectedSet={selectedSet}
                onToggleIds={toggleIds}
              />
            </div>
          </Flex>
        </Form>
      </Spin>
    </Drawer>
  )
}
