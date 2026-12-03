import { zodResolver } from '@hookform/resolvers/zod'
import { Col, Form, Modal, Row } from 'antd'
import { useEffect } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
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
  description: z.string().trim().min(1, 'Vui lòng nhập tên Permission').max(150, 'Tối đa 150 ký tự'),
  apiPath: z.string().trim().min(1, 'Vui lòng nhập API Path').max(150, 'Tối đa 150 ký tự'),
  method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']),
  module: z.string().trim().min(1, 'Vui lòng chọn Module'),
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
      notify.success(permission ? 'Đã cập nhật Permission' : 'Đã tạo mới Permission')
      onClose()
    })()
  }

  return (
    <Modal
      open={open}
      title={permission ? 'Chỉnh sửa Permission' : 'Tạo mới Permission'}
      okText={permission ? 'Lưu thay đổi' : 'Tạo mới'}
      cancelText="Huỷ"
      width={680}
      centered
      onOk={submitForm}
      onCancel={onClose}
      destroyOnHidden
    >
      <Form layout="vertical" onFinish={submitForm}>
        <button type="submit" hidden />
        <Row gutter={16}>
          <Col xs={24} sm={12}>
            <FormInput
              control={control}
              name="description"
              label="Tên Permission"
              required
              placeholder="Nhập tên quyền hạn..."
              maxLength={150}
            />
          </Col>
          <Col xs={24} sm={12}>
            <FormInput
              control={control}
              name="apiPath"
              label="API Path"
              required
              placeholder="Nhập path (VD: /api/v1/inspections)"
              maxLength={150}
            />
          </Col>
          <Col xs={24} sm={12}>
            <FormSelect
              control={control}
              name="method"
              label="Method"
              required
              placeholder="Chọn method"
              options={METHOD_OPTIONS}
            />
          </Col>
          <Col xs={24} sm={12}>
            <FormSelect
              control={control}
              name="module"
              label="Thuộc Module"
              required
              placeholder="Chọn module"
              options={MODULE_OPTIONS}
            />
          </Col>
        </Row>
      </Form>
    </Modal>
  )
}
