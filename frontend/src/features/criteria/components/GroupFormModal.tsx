import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useMemo } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { SheetForm } from '@/components/data-entry/SheetForm'
import { FormSection } from '@/components/data-entry/FormSection'
import { SheetModal } from '@/components/feedback/SheetModal'
import { FormInput } from '@/components/data-entry/FormInput'
import { FormSelect } from '@/components/data-entry/FormSelect'
import { FormSwitch } from '@/components/data-entry/FormSwitch'
import { useNotify } from '@/components/feedback/useNotify'
import type { CriterionGroup } from '@/features/criteria/criteria.types'
import { useCriterionGroups, useSaveGroup } from '@/features/criteria/hooks/useCriteria'
import { groupSchema, type GroupFormValues } from '@/features/criteria/schemas/criteria.schema'
import { useCompanies } from '@/features/organizations/hooks/useOrganizations'
import { applyFieldErrors, getErrorMessage } from '@/lib/http'
import { nextSequentialCode, uniqueAcronymCode } from '@/utils/auto-code'
import { foldSearchText, matchesSearch } from '@/utils/search-text'

interface CompanyOption {
  value: number
  label: string
  code?: string
  name: string
  englishName?: string
}

export interface GroupFormModalProps {
  open: boolean
  group?: CriterionGroup
  /** Thứ tự gợi ý khi thêm mới (sau nhóm cuối). */
  nextOrder: number
  onClose: () => void
  /** Gọi sau khi tạo nhóm mới thành công (vd. mở ngay bảng thêm tiêu chí hàng loạt). */
  onCreated?: (group: CriterionGroup) => void
}

export function GroupFormModal({ open, group, nextOrder, onClose, onCreated }: GroupFormModalProps) {
  const notify = useNotify()
  const save = useSaveGroup()
  const allGroups = useCriterionGroups()
  const companies = useCompanies({ page: 0, size: 100, active: true }, open)
  const { control, handleSubmit, reset, setError, setValue, formState } = useForm<GroupFormValues>({
    resolver: zodResolver(groupSchema),
    defaultValues: { code: '', name: '', companyId: null, sortOrder: nextOrder, active: true },
  })

  const existingCodes = useMemo(() => (allGroups.data ?? []).map((g) => g.code), [allGroups.data])
  const defaultCode = useMemo(() => nextSequentialCode('NTC', existingCodes, 2, '-'), [existingCodes])

  useEffect(() => {
    if (!open) return
    reset(
      group
        ? {
            code: group.code,
            name: group.name,
            companyId: group.companyId ?? null,
            sortOrder: group.sortOrder,
            active: group.active,
          }
        : { code: defaultCode, name: '', companyId: null, sortOrder: nextOrder, active: true },
    )
  }, [open, group, nextOrder, defaultCode, reset])

  const watchedName = useWatch({ control, name: 'name' })
  useEffect(() => {
    if (!open || group || formState.dirtyFields.code) return
    const trimmed = (watchedName ?? '').trim()
    const generated = trimmed ? uniqueAcronymCode(trimmed, existingCodes, '', 'NTC') : defaultCode
    setValue('code', generated, { shouldValidate: false })
  }, [open, group, watchedName, existingCodes, defaultCode, formState.dirtyFields.code, setValue])

  const companyOptions = useMemo<CompanyOption[]>(() => {
    const list: CompanyOption[] = (companies.data?.items ?? []).map((c) => ({
      value: c.id,
      label: `${c.code} – ${c.name}`,
      code: c.code,
      name: c.name,
      englishName: c.englishName,
    }))
    if (group?.companyId && group.companyName && !list.some((o) => o.value === group.companyId)) {
      list.unshift({ value: group.companyId, label: group.companyName, name: group.companyName })
    }
    return list
  }, [companies.data, group])

  const onSubmit = handleSubmit((values) =>
    save.mutate(
      { id: group?.id, body: values },
      {
        onSuccess: (saved) => {
          notify.success(group ? 'Đã cập nhật nhóm' : 'Đã thêm nhóm')
          onClose()
          if (!group) onCreated?.(saved)
        },
        onError: (err) => {
          if (!applyFieldErrors(err, setError)) notify.error(getErrorMessage(err))
        },
      },
    ),
  )

  return (
    <SheetModal
      open={open}
      title={group ? 'Sửa nhóm tiêu chí' : 'Thêm nhóm tiêu chí'}
      okText="Lưu"
      confirmLoading={save.isPending}
      onOk={() => void onSubmit()}
      onCancel={onClose}
    >
      <SheetForm onSubmit={() => void onSubmit()}>
        <FormSection hint={`Để trống công ty nếu nhóm dùng chung cho mọi công ty.${group ? '' : ' Mã tự sinh theo tên, có thể sửa lại.'}`}>
          <FormInput control={control} name="name" label="Tên nhóm" required autoFocus={!group} maxLength={200} placeholder="VD: Vệ sinh khu bếp" />
          <FormInput control={control} name="code" label="Mã nhóm" required maxLength={30} placeholder="Tự động sinh" />
          <FormSelect
            control={control}
            name="companyId"
            label="Công ty áp dụng"
            placeholder="Dùng chung (tìm theo mã hoặc tên công ty)"
            allowClear
            showSearch={{
              filterOption: (input, o) => {
                const opt = o as CompanyOption | undefined
                return !!opt && matchesSearch(foldSearchText(input), opt.code, opt.name, opt.englishName)
              },
            }}
            options={companyOptions}
            loading={companies.isLoading}
            popupMatchSelectWidth={440}
            classNames={{ popup: { root: 'company-popup' } }}
            notFoundContent="Không tìm thấy công ty phù hợp"
            optionRender={(o) => {
              const data = o.data as CompanyOption
              return (
                <div className="company-opt">
                  {data.code && <span className="company-opt__code">{data.code}</span>}
                  <span className="company-opt__name">{data.name}</span>
                  {data.englishName && <span className="company-opt__code">{data.englishName}</span>}
                </div>
              )
            }}
            labelRender={(l) => <span title={String(l.label)}>{l.label}</span>}
          />
          <FormSwitch control={control} name="active" label="Đang hoạt động" />
        </FormSection>
      </SheetForm>
    </SheetModal>
  )
}
