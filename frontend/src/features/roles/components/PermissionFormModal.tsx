import { zodResolver } from '@hookform/resolvers/zod'
import { Col, Form, Modal, Row } from 'antd'
import { useEffect } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { FormInput } from '@/components/data-entry/FormInput'
import { FormSelect } from '@/components/data-entry/FormSelect'
import { FormTextarea } from '@/components/data-entry/FormTextarea'
import { useNotify } from '@/components/feedback/useNotify'
import { MODULE_LABEL, deriveApiMeta, type PermissionInfo } from '@/features/roles/roles.types'

const HTTP_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const

const permissionFormSchema = z.object({
  description: z.string().trim().min(3, 'Mô tả tối thiểu 3 ký tự').max(200, 'Tối đa 200 ký tự'),
  apiPath: z.string().trim().min(1, 'API Path không được để trống'),
  method: z.enum(HTTP_METHODS),
  module: z.string().min(1, 'Chọn module'),
})

type PermissionFormValues = z.infer<typeof permissionFormSchema>

export interface PermissionFormModalProps {
  open: boolean
  permission?: PermissionInfo
  onClose: () => void
  onSave: (p: PermissionInfo & { apiPath?: string; method?: string; isCustom?: boolean }) => void
}

const MODULE_OPTIONS = Object.entries(MODULE_LABEL).map(([value, label]) => ({
  value,
  label: `${value.toUpperCase()} (${label})`,
}))

function generatePermissionCode(module: string, actionSlug: string): string {
  return `${module}:${actionSlug}:${Date.now().toString().slice(-3)}`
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

  const onSubmit = handleSubmit((values) => {
    const actionSlug = values.method === 'GET' ? 'read' : values.method === 'POST' ? 'create' : values.method === 'DELETE' ? 'delete' : 'manage'
    const code = permission?.code ?? generatePermissionCode(values.module, actionSlug)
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
  })

  return (
    <Modal
      open={open}
      title={permission ? 'Chỉnh sửa Permission' : 'Tạo mới Permission'}
      okText={permission ? 'Lưu thay đổi' : 'Tạo mới'}
      cancelText="Huỷ"
      onCancel={onClose}
      onOk={() => void onSubmit()}
      destroyOnClose
      width={560}
    >
      <Form layout="vertical" onFinish={() => void onSubmit()} style={{ marginTop: 16 }}>
        <Row gutter={12}>
          <Col span={10}>
            <FormSelect
              control={control}
              name="method"
              label="HTTP Method"
              options={HTTP_METHODS.map((m) => ({ value: m, label: m }))}
            />
          </Col>
          <Col span={14}>
            <FormSelect
              control={control}
              name="module"
              label="Module nghiệp vụ"
              options={MODULE_OPTIONS}
              disabled={Boolean(permission)}
            />
          </Col>
        </Row>

        <FormInput
          control={control}
          name="apiPath"
          label="API Path mapping"
          placeholder="VD: /api/v1/users hoặc /api/v1/inspections/{id}"
          extra="Dùng để đối soát với backend Spring Security AntMatcher."
        />

        <FormTextarea
          control={control}
          name="description"
          label="Mô tả ý nghĩa quyền hạn"
          placeholder="Mô tả rõ hành động người dùng được phép thực hiện..."
          autoSize={{ minRows: 2, maxRows: 4 }}
          maxLength={200}
        />
      </Form>
    </Modal>
  )
}
