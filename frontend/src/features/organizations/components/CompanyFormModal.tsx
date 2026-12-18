import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { SheetForm } from '@/components/data-entry/SheetForm'
import { FormSection } from '@/components/data-entry/FormSection'
import { SheetModal } from '@/components/feedback/SheetModal'
import { FormInput } from '@/components/data-entry/FormInput'
import { FormSwitch } from '@/components/data-entry/FormSwitch'
import { useNotify } from '@/components/feedback/useNotify'
import { useSaveCompany } from '@/features/organizations/hooks/useOrganizations'
import type { Company } from '@/features/organizations/organizations.types'
import { companySchema, type CompanyFormValues } from '@/features/organizations/schemas/organization.schema'
import { applyFieldErrors, getErrorMessage } from '@/lib/http'

const EMPTY: CompanyFormValues = { code: '', name: '', englishName: '', active: true }

export interface CompanyFormModalProps {
  open: boolean
  /** Có giá trị = sửa; undefined = thêm mới. */
  company?: Company
  onClose: () => void
}

export function CompanyFormModal({ open, company, onClose }: CompanyFormModalProps) {
  const notify = useNotify()
  const save = useSaveCompany()
  const { control, handleSubmit, reset, setError } = useForm<CompanyFormValues>({
    resolver: zodResolver(companySchema),
    defaultValues: EMPTY,
  })

  useEffect(() => {
    if (open) {
      reset(
        company
          ? { code: company.code, name: company.name, englishName: company.englishName ?? '', active: company.active }
          : EMPTY,
      )
    }
  }, [open, company, reset])

  const onSubmit = handleSubmit((values) =>
    save.mutate(
      { id: company?.id, body: { ...values, englishName: values.englishName || undefined } },
      {
        onSuccess: () => {
          notify.success(company ? 'Đã cập nhật công ty' : 'Đã thêm công ty')
          onClose()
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
      title={company ? 'Sửa công ty' : 'Thêm công ty'}
      okText="Lưu"
      confirmLoading={save.isPending}
      onOk={() => void onSubmit()}
      onCancel={onClose}
    >
      <SheetForm onSubmit={() => void onSubmit()}>
        <FormSection>
          <FormInput control={control} name="code" label="Mã công ty" required autoFocus={!company} maxLength={30} placeholder="VD: LOTUS" />
          <FormInput control={control} name="name" label="Tên công ty" required maxLength={200} placeholder="VD: Công ty Cổ phần Tập đoàn Lotus" />
          <FormInput control={control} name="englishName" label="Tên tiếng Anh" maxLength={200} placeholder="VD: Lotus Group Joint Stock Company" />
          <FormSwitch control={control} name="active" label="Đang hoạt động" />
        </FormSection>
      </SheetForm>
    </SheetModal>
  )
}
