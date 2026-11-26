import { EditOutlined, PlusCircleOutlined, UnorderedListOutlined } from '@ant-design/icons'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, Flex, Tag } from 'antd'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { DetailDrawer } from '@/components/feedback/detail'
import { useNotify } from '@/components/feedback/useNotify'
import { CriterionBatchPane } from '@/features/criteria/components/CriterionBatchPane'
import { CriterionModeTabs } from '@/features/criteria/components/CriterionModeTabs'
import { CriterionSingleForm } from '@/features/criteria/components/CriterionSingleForm'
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

  const [userMode, setUserMode] = useState<'single' | 'batch' | null>(null)
  const mode = criterion ? 'single' : (userMode ?? defaultMode ?? 'single')
  const [pasteOpen, setPasteOpen] = useState(false)
  const [pasteText, setPasteText] = useState('')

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

  const handleClose = useCallback(() => {
    setUserMode(null)
    setPasteOpen(false)
    setPasteText('')
    onClose()
  }, [onClose])

  const batchEditor = useBatchCriterionEditor(selectedGroup, handleClose)

  const prevOpenRef = useRef(false)
  useEffect(() => {
    if (open && !prevOpenRef.current) {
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
    }
    prevOpenRef.current = open
  }, [open, criterion, defaultGroupId, activeGroups, existingCodes, reset])

  // Tự sinh mã tiêu chí khi người dùng đổi nhóm hoặc gõ tên (chỉ khi tạo mới và chưa tự gõ mã)
  const isCodeDirty = formState.dirtyFields.code
  const watchedName = useWatch({ control, name: 'name' })

  useEffect(() => {
    if (!open || criterion || isCodeDirty) return
    if (!selectedGroup) return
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

  const groupOptions = useMemo(
    () =>
      activeGroups.map((g) => ({
        value: g.id,
        label: `${g.code} – ${g.name}${g.companyName ? ` (${g.companyName})` : ''}`,
      })),
    [activeGroups],
  )

  const handleSelectGroup = useCallback(
    (val: number) => {
      setValue('groupId', val, { shouldValidate: true })
    },
    [setValue],
  )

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
      audit={
        criterion
          ? {
              updatedAt: formatDateTime(criterion.updatedAt),
            }
          : undefined
      }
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
      {!criterion && <CriterionModeTabs mode={mode} onChange={setUserMode} />}

      {mode === 'single' ? (
        <CriterionSingleForm
          control={control}
          setValue={setValue}
          criterion={criterion}
          groupOptions={groupOptions}
          onSubmit={onSubmit}
        />
      ) : (
        <CriterionBatchPane
          selectedGroupId={selectedGroupId}
          selectedGroup={selectedGroup}
          groupOptions={groupOptions}
          onSelectGroup={handleSelectGroup}
          batchEditor={batchEditor}
          pasteOpen={pasteOpen}
          onTogglePaste={() => setPasteOpen((v) => !v)}
          onClosePaste={() => setPasteOpen(false)}
          pasteText={pasteText}
          onChangePasteText={setPasteText}
        />
      )}
    </DetailDrawer>
  )
}
