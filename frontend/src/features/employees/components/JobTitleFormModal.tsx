import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { FormInput } from '@/components/data-entry/FormInput'
import { FormSection } from '@/components/data-entry/FormSection'
import { FormSwitch } from '@/components/data-entry/FormSwitch'
import { SheetForm } from '@/components/data-entry/SheetForm'
import { SheetModal } from '@/components/feedback/SheetModal'
import { useNotify } from '@/components/feedback/useNotify'
import type { JobTitle } from '@/features/employees/employees.types'
import { useSaveJobTitle } from '@/features/employees/hooks/useJobTitles'
import { jobTitleSchema, type JobTitleFormValues } from '@/features/employees/schemas/job-title.schema'
import { applyFieldErrors, getErrorMessage } from '@/lib/http'

const EMPTY: JobTitleFormValues = { name: '', active: true }

export interface JobTitleFormModalProps {
  open: boolean
  /** Có giá trị = sửa; undefined = thêm mới. */
  jobTitle?: JobTitle
  onClose: () => void
}

export function JobTitleFormModal({ open, jobTitle, onClose }: JobTitleFormModalProps) {
  const notify = useNotify()
  const save = useSaveJobTitle()
  const { control, handleSubmit, reset, setError } = useForm<JobTitleFormValues>({
    resolver: zodResolver(jobTitleSchema),
    defaultValues: EMPTY,
  })

  useEffect(() => {
    if (!open) return
    reset(
      jobTitle
        ? { name: jobTitle.name, active: jobTitle.active }
        : EMPTY,
    )
  }, [open, jobTitle, reset])

  const onSubmit = handleSubmit((values) =>
    save.mutate(
      { id: jobTitle?.id, body: values },
      {
        onSuccess: () => {
          notify.success(jobTitle ? 'Đã cập nhật chức danh' : 'Đã thêm chức danh')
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
      title={jobTitle ? 'Sửa chức danh' : 'Thêm chức danh'}
      okText="Lưu"
      confirmLoading={save.isPending}
      onOk={() => void onSubmit()}
      onCancel={onClose}
    >
      <SheetForm onSubmit={() => void onSubmit()}>
        <FormSection title="Thông tin">
          <FormInput control={control} name="name" label="Tên chức danh" required autoFocus={!jobTitle} maxLength={150} placeholder="VD: Cửa hàng trưởng" />
          <FormSwitch control={control} name="active" label="Đang sử dụng" />
        </FormSection>
      </SheetForm>
    </SheetModal>
  )
}
