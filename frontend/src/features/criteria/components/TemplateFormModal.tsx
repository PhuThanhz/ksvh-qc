import { CloseOutlined } from '@ant-design/icons'
import { zodResolver } from '@hookform/resolvers/zod'
import { Drawer, Flex, Form, Spin } from 'antd'
import { useCallback } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useNotify } from '@/components/feedback/useNotify'
import { TemplateBasicInfoFields } from '@/features/criteria/components/template/TemplateBasicInfoFields'
import { TemplateCriteriaSelector } from '@/features/criteria/components/template/TemplateCriteriaSelector'
import { TemplateFormDrawerFooter } from '@/features/criteria/components/template/TemplateFormDrawerFooter'
import { TemplateFormDrawerHeader } from '@/features/criteria/components/template/TemplateFormDrawerHeader'
import { TemplateGroupSelector } from '@/features/criteria/components/template/TemplateGroupSelector'
import {
  EMPTY_FORM,
  EMPTY_IDS,
  useTemplateFormData,
} from '@/features/criteria/components/template/useTemplateFormData'
import { useSaveTemplate } from '@/features/criteria/hooks/useTemplates'
import { templateSchema, type TemplateFormValues } from '@/features/criteria/schemas/criteria.schema'
import { applyFieldErrors, getErrorMessage } from '@/lib/http'

export interface TemplateFormModalProps {
  open: boolean
  templateId?: number
  onClose: () => void
}

export function TemplateFormModal({ open, templateId, onClose }: TemplateFormModalProps) {
  const notify = useNotify()
  const save = useSaveTemplate()

  const {
    control,
    handleSubmit,
    reset,
    setError,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<TemplateFormValues>({
    resolver: zodResolver(templateSchema),
    defaultValues: EMPTY_FORM,
  })

  const companyId = useWatch({ control, name: 'companyId' }) ?? null
  const selectedIds = useWatch({ control, name: 'criterionIds' }) ?? EMPTY_IDS

  const {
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
  } = useTemplateFormData({ open, templateId, companyId, selectedIds, reset })

  const toggleIds = useCallback(
    (ids: readonly number[], turnOn: boolean) => {
      const current = getValues('criterionIds') ?? EMPTY_IDS
      const next = new Set(current)
      ids.forEach((id) => (turnOn ? next.add(id) : next.delete(id)))
      setValue('criterionIds', [...next], { shouldDirty: true, shouldValidate: true })
    },
    [getValues, setValue],
  )

  const handleClose = useCallback(() => {
    resetFilters()
    onClose()
  }, [resetFilters, onClose])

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
          inspectionType: 'Định kỳ',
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
        <TemplateFormDrawerHeader
          editing={editing}
          templateName={detail.data?.name}
          selectedCount={selectedSet.size}
          totalCount={all.length}
          onSelectAll={() => toggleIds(allIds, true)}
          onDeselectAll={() => toggleIds(allIds, false)}
        />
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
        <TemplateFormDrawerFooter
          error={errors.criterionIds?.message}
          selectedCount={selectedSet.size}
          selectedGroupCount={groupStats.filter((g) => g.selectedCount > 0).length}
          totalGroupCount={groupStats.length}
          loading={loading}
          saving={save.isPending}
          editing={editing}
          onClose={handleClose}
          onSubmit={() => void onSubmit()}
        />
      }
    >
      <Spin spinning={loading}>
        <Form layout="vertical" onFinish={() => void onSubmit()}>
          <button type="submit" hidden />
          <Flex
            vertical
            gap={16}
            style={{ maxWidth: 1480, margin: '0 auto', height: 'calc(100vh / var(--app-zoom) - 196px)', minHeight: 480 }}
          >
            <TemplateBasicInfoFields
              control={control}
              editing={editing}
              companyOptions={companyOptions}
              companyLoading={companies.isLoading}
            />

            <div
              style={{
                flex: 1,
                minHeight: 0,
                display: 'grid',
                gridTemplateColumns: '320px 1fr',
                gap: 16,
              }}
            >
              <TemplateGroupSelector
                groupStats={groupStats}
                activeGroupId={activeGroupId}
                totalCriteriaCount={all.length}
                selectedSet={selectedSet}
                onSelectGroup={setUserGroupId}
                onToggleIds={toggleIds}
                allIds={allIds}
              />

              <TemplateCriteriaSelector
                currentGroupName={currentGroup?.name}
                displayedCriteria={displayedCriteria}
                selectedSet={selectedSet}
                keyword={keyword}
                onKeywordChange={setKeyword}
                statusFilter={statusFilter}
                onStatusFilterChange={setStatusFilter}
                impactFilter={impactFilter}
                onImpactFilterChange={setImpactFilter}
                onToggleIds={toggleIds}
                activeGroupId={activeGroupId}
                companyId={companyId}
              />
            </div>
          </Flex>
        </Form>
      </Spin>
    </Drawer>
  )
}
