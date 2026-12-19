import { EditOutlined, FileExcelOutlined, PlusCircleOutlined, UnorderedListOutlined } from '@ant-design/icons'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { Button, Flex, Tag } from 'antd'
import { useEffect, useMemo, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { ExcelImportModal } from '@/components/excel'
import { DetailDrawer } from '@/components/feedback/detail'
import { useNotify } from '@/components/feedback/useNotify'
import { criteriaExcelApi } from '@/features/criteria/api/criteria.api'
import { criteriaKeys } from '@/features/criteria/api/criteria.keys'
import { CriterionBatchSection } from '@/features/criteria/components/CriterionBatchSection'
import { CriterionSingleFields } from '@/features/criteria/components/CriterionSingleFields'
import type { Criterion, CriterionGroup } from '@/features/criteria/criteria.types'
import { useBatchCriterionEditor } from '@/features/criteria/hooks/useBatchCriterionEditor'
import { useCriteriaList, useSaveCriterion } from '@/features/criteria/hooks/useCriteria'
import { useDefaultSortOrder } from '@/features/criteria/hooks/useDefaultSortOrder'
import { criterionSchema, type CriterionFormValues } from '@/features/criteria/schemas/criteria.schema'
import { applyFieldErrors, getErrorMessage } from '@/lib/http'
import { nextSequentialCode, uniqueAcronymCode } from '@/utils/auto-code'
import { formatDateTime } from '@/utils/format-date'

export interface CriterionFormModalProps {
  open: boolean
  criterion?: Criterion
  groups: readonly CriterionGroup[]
  defaultGroupId?: number
  defaultMode?: 'single' | 'batch'
  onClose: () => void
}

function emptyValues(groupId?: number): CriterionFormValues {
  return {
    groupId: groupId ?? null,
    code: '',
    name: '',
    checkMethod: '',
    evidenceRequired: '',
    baseImpact: 2,
    sortOrder: 1,
    active: true,
  }
}

export function CriterionFormModal({
  open,
  criterion,
  groups,
  defaultGroupId,
  defaultMode,
  onClose,
}: CriterionFormModalProps) {
  const notify = useNotify()
  const qc = useQueryClient()
  const save = useSaveCriterion()
  const allCriteria = useCriteriaList({ page: 0, size: 200 })

  const [modeOverride, setModeOverride] = useState<'single' | 'batch' | null>(null)
  const [excelOpen, setExcelOpen] = useState(false)
  const [excelImported, setExcelImported] = useState(false)
  const mode: 'single' | 'batch' = criterion ? 'single' : (modeOverride ?? defaultMode ?? 'single')

  const handleClose = () => {
    setModeOverride(null)
    onClose()
  }

  const activeGroups = useMemo(
    () => groups.filter((g) => g.active || g.id === criterion?.groupId),
    [groups, criterion],
  )

  const { control, handleSubmit, reset, setError, setValue, formState } = useForm<CriterionFormValues>({
    resolver: zodResolver(criterionSchema),
    defaultValues: emptyValues(defaultGroupId),
  })

  const selectedGroupId = useWatch({ control, name: 'groupId' })
  const selectedGroup = useMemo(
    () => activeGroups.find((g) => g.id === selectedGroupId),
    [activeGroups, selectedGroupId],
  )

  const existingCodes = useMemo(
    () => (allCriteria.data?.items ?? []).map((c) => c.code),
    [allCriteria.data?.items],
  )

  const batchEditor = useBatchCriterionEditor(selectedGroup, handleClose)

  useEffect(() => {
    if (!open) return
    if (criterion) {
      reset({
        groupId: criterion.groupId,
        code: criterion.code,
        name: criterion.name,
        checkMethod: criterion.checkMethod ?? '',
        evidenceRequired: criterion.evidenceRequired ?? '',
        baseImpact: criterion.baseImpact,
        sortOrder: criterion.sortOrder,
        active: criterion.active,
      })
    } else {
      const initGid = defaultGroupId ?? activeGroups[0]?.id ?? null
      const initGroup = activeGroups.find((g) => g.id === initGid)
      const initPrefix = initGroup ? `TC-${initGroup.code.replace(/^GRP-?/i, '')}` : 'TC'
      const initCode = nextSequentialCode(initPrefix, existingCodes, 2, '-')
      reset({
        ...emptyValues(initGid ?? undefined),
        code: initCode,
      })
    }
  }, [open, criterion, defaultGroupId]) // eslint-disable-line react-hooks/exhaustive-deps

  const isCodeDirty = formState.dirtyFields.code
  const watchedName = useWatch({ control, name: 'name' })

  useEffect(() => {
    if (!open || criterion || isCodeDirty || !selectedGroup) return
    const groupPrefix = `TC-${selectedGroup.code.replace(/^GRP-?/i, '')}`
    const trimmed = (watchedName ?? '').trim()
    const generated = trimmed
      ? uniqueAcronymCode(trimmed, existingCodes, groupPrefix, groupPrefix)
      : nextSequentialCode(groupPrefix, existingCodes, 2, '-')
    setValue('code', generated, { shouldValidate: false })
  }, [open, criterion, selectedGroupId, selectedGroup, watchedName, existingCodes, isCodeDirty, setValue])

  useDefaultSortOrder({ enabled: open && !criterion && !formState.dirtyFields.sortOrder, group: selectedGroup, criteria: allCriteria.data?.items, setValue })

  const onSubmit = handleSubmit((v) =>
    save.mutate(
      {
        id: criterion?.id,
        body: {
          ...v,
          groupId: v.groupId ?? 0,
          checkMethod: v.checkMethod || undefined,
          evidenceRequired: v.evidenceRequired || undefined,
        },
      },
      {
        onSuccess: () => {
          notify.success(criterion ? 'Đã cập nhật tiêu chí kiểm soát' : 'Đã thêm tiêu chí kiểm soát')
          handleClose()
        },
        onError: (err) => {
          if (!applyFieldErrors(err, setError)) notify.error(getErrorMessage(err))
        },
      },
    ),
  )

  const groupOptions = activeGroups.map((g) => ({
    value: g.id,
    label: `${g.code} – ${g.name}${g.companyName ? ` (${g.companyName})` : ''}`,
  }))

  return (
    <>
      <DetailDrawer
        open={open}
        onClose={handleClose}
        fit
        form="wide"
        maskClosable={false}
        closeText="Huỷ"
        icon={criterion ? <EditOutlined /> : mode === 'batch' ? <UnorderedListOutlined /> : <PlusCircleOutlined />}
        title={
          criterion ? (
            <Flex align="center" justify="center" gap={8}>
              <span>Chỉnh sửa tiêu chí</span>
              <Tag color="blue" style={{ fontWeight: 600 }}>
                {criterion.code}
              </Tag>
            </Flex>
          ) : mode === 'batch' ? (
            'Thêm nhiều tiêu chí'
          ) : (
            'Thêm tiêu chí'
          )
        }
        audit={criterion ? { updatedAt: formatDateTime(criterion.updatedAt) } : undefined}
        footerNote={mode === 'batch' ? <span className="batch-drawer__code">{batchEditor.codeNote}</span> : undefined}
        actions={
          mode === 'batch' ? (
            <Button
              type="primary"
              loading={batchEditor.saving}
              disabled={!selectedGroup || batchEditor.filledCount === 0}
              onClick={() => void batchEditor.save()}
            >
              {batchEditor.filledCount > 1 ? `Thêm ${batchEditor.filledCount} tiêu chí` : 'Thêm tiêu chí'}
            </Button>
          ) : (
            <Button type="primary" loading={save.isPending} onClick={() => void onSubmit()}>
              {criterion ? 'Lưu thay đổi' : 'Tạo tiêu chí'}
            </Button>
          )
        }
      >
        {!criterion && (
          <div className="criterion-mode-bar" role="tablist" aria-label="Cách nhập tiêu chí">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'single'}
              className={`criterion-mode-bar__btn${mode === 'single' ? ' is-active' : ''}`}
              onClick={() => setModeOverride('single')}
            >
              <PlusCircleOutlined /> Nhập từng tiêu chí
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'batch'}
              className={`criterion-mode-bar__btn${mode === 'batch' ? ' is-active' : ''}`}
              onClick={() => setModeOverride('batch')}
            >
              <UnorderedListOutlined /> Nhập nhiều dòng
            </button>
            <button
              type="button"
              className="criterion-mode-bar__btn criterion-mode-bar__btn--excel"
              onClick={() => setExcelOpen(true)}
            >
              <FileExcelOutlined /> Nhập từ Excel
            </button>
          </div>
        )}

        {mode === 'single' ? (
          <CriterionSingleFields
            control={control}
            groupOptions={groupOptions}
            editing={Boolean(criterion)}
            onSubmit={() => void onSubmit()}
          />
        ) : (
          <CriterionBatchSection
            selectedGroupId={selectedGroupId}
            selectedGroup={selectedGroup}
            groupOptions={groupOptions}
            onSelectGroup={(val) => setValue('groupId', val, { shouldValidate: true })}
            batchEditor={batchEditor}
          />
        )}
      </DetailDrawer>

      <ExcelImportModal
        open={excelOpen}
        title="Nhập nhóm tiêu chí & tiêu chí từ Excel"
        sheets={['Nhóm tiêu chí', 'Tiêu chí']}
        onDownloadTemplate={criteriaExcelApi.criteriaTemplate}
        onUpload={criteriaExcelApi.importCriteria}
        onImported={() => {
          setExcelImported(true)
          void qc.invalidateQueries({ queryKey: criteriaKeys.all })
        }}
        onClose={() => {
          setExcelOpen(false)
          if (excelImported && !watchedName?.trim()) handleClose()
          setExcelImported(false)
        }}
        errorMessage={getErrorMessage}
      />
    </>
  )
}
