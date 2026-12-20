import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { SheetForm } from '@/components/data-entry/SheetForm'
import { FormSection } from '@/components/data-entry/FormSection'
import { SheetModal } from '@/components/feedback/SheetModal'
import { FormInput } from '@/components/data-entry/FormInput'
import { FormSelect } from '@/components/data-entry/FormSelect'
import { useNotify } from '@/components/feedback/useNotify'
import type { PermissionInfo } from '@/features/roles/roles.types'
import {
  buildCustomPermissionCode,
  deriveApiMeta,
  METHOD_OPTIONS,
  MODULE_OPTIONS,
} from '@/features/roles/utils/permission-meta'

const permissionFormSchema = z.object({
  description: z.string().trim().min(1, 'Vui lòng nhập tên quyền').max(150, 'Tối đa 150 ký tự'),
  apiPath: z.string().trim().min(1, 'Vui lòng nhập đường dẫn API').max(150, 'Tối đa 150 ký tự'),
  method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']),
  module: z.string().trim().min(1, 'Vui lòng chọn phân hệ'),
})

export type PermissionFormValues = z.infer<typeof permissionFormSchema>

export interface PermissionFormModalProps {
  open: boolean
  permission?: PermissionInfo & { apiPath?: string; method?: string }
  onClose: () => void
  onSave: (item: PermissionInfo & { apiPath: string; method: string; isCustom?: boolean }) => void
}

export function PermissionFormModal({
  open,
  permission,
  onClose,
  onSave,
}: PermissionFormModalProps) {
  const notify = useNotify()
  const { control, handleSubmit, reset, setValue, formState } = useForm<PermissionFormValues>({
    resolver: zodResolver(permissionFormSchema),
    defaultValues: {
      description: '',
      apiPath: '/api/v1/users',
      method: 'GET',
      module: 'user',
    },
  })

  const watchedModule = useWatch({ control, name: 'module' })
  const watchedMethod = useWatch({ control, name: 'method' })

  useEffect(() => {
    if (!open || permission || formState.dirtyFields.apiPath) return
    const mod = watchedModule || 'user'
    const base = `/api/v1/${mod}s`
    const nextPath =
      watchedMethod === 'PUT' || watchedMethod === 'PATCH' || watchedMethod === 'DELETE'
        ? `${base}/{id}`
        : base
    setValue('apiPath', nextPath, { shouldValidate: false })
  }, [open, permission, watchedModule, watchedMethod, formState.dirtyFields.apiPath, setValue])

  useEffect(() => {
    if (!open) return
    if (permission) {
      const meta = deriveApiMeta(permission)
      reset({
        description: permission.description,
        apiPath: meta.apiPath,
        method: (meta.method as PermissionFormValues['method']) || 'GET',
        module: permission.module,
      })
    } else {
      reset({
        description: '',
        apiPath: '/api/v1/users',
        method: 'GET',
        module: 'user',
      })
    }
  }, [open, permission, reset])

  const submitForm = () => {
    void handleSubmit((values) => {
      const code = permission?.code ?? buildCustomPermissionCode(values.module, values.method)
      onSave({
        code,
        module: values.module,
        description: values.description,
        roles: permission?.roles ?? [],
        apiPath: values.apiPath,
        method: values.method,
        isCustom: true,
      })
      notify.success(permission ? 'Đã cập nhật quyền' : 'Đã tạo quyền')
      onClose()
    })()
  }

  return (
    <SheetModal
      open={open}
      title={permission ? 'Sửa quyền' : 'Thêm quyền'}
      okText="Lưu"
      onOk={submitForm}
      onCancel={onClose}
    >
      <SheetForm onSubmit={submitForm}>
        <FormSection hint="Lưu xong, gán quyền này cho vai trò ở trang Vai trò người dùng.">
          <FormInput control={control} name="description" label="Tên quyền" required autoFocus={!permission} placeholder="VD: Xem danh sách phiếu chấm" maxLength={150} />
          <FormSelect control={control} name="module" label="Thuộc module" required placeholder="Chọn module" options={MODULE_OPTIONS} />
          <FormSelect control={control} name="method" label="Thao tác" required placeholder="Chọn thao tác" options={METHOD_OPTIONS} />
          <FormInput control={control} name="apiPath" label="Đường dẫn API" required placeholder="VD: /api/v1/inspections" maxLength={150} />
        </FormSection>
      </SheetForm>
    </SheetModal>
  )
}
