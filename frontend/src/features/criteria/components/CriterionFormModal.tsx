import { EditOutlined, PlusCircleOutlined, UnorderedListOutlined } from '@ant-design/icons'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, Flex, Segmented, Tag } from 'antd'
import { useEffect, useMemo, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { DetailDrawer } from '@/components/feedback/detail'
import { useNotify } from '@/components/feedback/useNotify'
import { CriterionBatchSection } from '@/features/criteria/components/CriterionBatchSection'
import { CriterionSingleFields } from '@/features/criteria/components/CriterionSingleFields'
import type { Criterion, CriterionGroup } from '@/features/criteria/criteria.types'
import { useBatchCriterionEditor } from '@/features/criteria/hooks/useBatchCriterionEditor'
import { useCriteriaList, useSaveCriterion } from '@/features/criteria/hooks/useCriteria'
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
  const save = useSaveCriterion()
  const allCriteria = useCriteriaList({ page: 0, size: 200 })

  const [modeOverride, setModeOverride] = useState<'single' | 'batch' | null>(null)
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
    <DetailDrawer
      open={open}
      onClose={handleClose}
      fit={false}
      maskClosable={false}
      closeText="Huỷ"
      icon={criterion ? <EditOutlined /> : mode === 'batch' ? <UnorderedListOutlined /> : <PlusCircleOutlined />}
      title={
        criterion ? (
          <Flex align="center" gap={8}>
            <span>Chỉnh sửa tiêu chí</span>
            <Tag color="blue" style={{ fontWeight: 600 }}>
              {criterion.code}
            </Tag>
          </Flex>
        ) : mode === 'batch' ? (
          'Thêm tiêu chí hàng loạt'
        ) : (
          'Thêm tiêu chí kiểm soát'
        )
      }
      subtitle={
        criterion
          ? `Cập nhật nội dung đánh giá và mức độ ảnh hưởng của tiêu chí ${criterion.code}`
          : mode === 'batch'
            ? 'Nhập nhanh danh sách tiêu chí, hỗ trợ dán từ Excel (Ctrl+V) và áp dụng mức độ rủi ro hàng loạt'
            : 'Nhập thông tin tiêu chí, phương pháp đánh giá và mức độ ảnh hưởng rủi ro cơ sở'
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
        <div style={{ marginBottom: 16 }}>
          <Segmented
            value={mode}
            onChange={(v) => setModeOverride(v as 'single' | 'batch')}
            options={[
              { label: 'Thêm từng tiêu chí (Chi tiết)', value: 'single', icon: <PlusCircleOutlined /> },
              { label: 'Thêm nhiều tiêu chí (Hàng loạt / Excel)', value: 'batch', icon: <UnorderedListOutlined /> },
            ]}
            block
            size="large"
          />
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
  )
}
