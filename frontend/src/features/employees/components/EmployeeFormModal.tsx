import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { SheetForm } from '@/components/data-entry/SheetForm'
import { FormSection } from '@/components/data-entry/FormSection'
import { SheetModal } from '@/components/feedback/SheetModal'
import { FormField } from '@/components/data-entry/FormField'
import { FormInput } from '@/components/data-entry/FormInput'
import { FormSwitch } from '@/components/data-entry/FormSwitch'
import { useNotify } from '@/components/feedback/useNotify'
import type { Employee, EmployeePayload } from '@/features/employees/employees.types'
import { useEmployees, useSaveEmployee } from '@/features/employees/hooks/useEmployees'
import { employeeSchema, type EmployeeFormValues } from '@/features/employees/schemas/employee.schema'
import { OrgUnitPicker } from '@/features/organizations'
import { UserPicker } from '@/features/users'
import { applyFieldErrors, getErrorMessage } from '@/lib/http'
import { nextSequentialCode } from '@/utils/auto-code'

const EMPTY: EmployeeFormValues = {
  employeeCode: '',
  fullName: '',
  jobTitle: '',
  orgUnitId: null,
  phone: '',
  email: '',
  userId: null,
  active: true,
}

function toFormValues(e: Employee): EmployeeFormValues {
  return {
    employeeCode: e.employeeCode,
    fullName: e.fullName,
    jobTitle: e.jobTitle ?? '',
    orgUnitId: e.orgUnitId,
    phone: e.phone ?? '',
    email: e.email ?? '',
    userId: e.userId,
    active: e.active,
  }
}

function toPayload(v: EmployeeFormValues): EmployeePayload {
  return {
    employeeCode: v.employeeCode,
    fullName: v.fullName,
    jobTitle: v.jobTitle || undefined,
    orgUnitId: v.orgUnitId ?? undefined,
    phone: v.phone || undefined,
    email: v.email || undefined,
    userId: v.userId ?? undefined,
    active: v.active,
  }
}

export interface EmployeeFormModalProps {
  open: boolean
  employee?: Employee
  onClose: () => void
}

export function EmployeeFormModal({ open, employee, onClose }: EmployeeFormModalProps) {
  const notify = useNotify()
  const save = useSaveEmployee()
  const allEmployees = useEmployees({ page: 0, size: 100 })
  const { control, handleSubmit, reset, setError } = useForm<EmployeeFormValues>({
    resolver: zodResolver(employeeSchema),
    defaultValues: EMPTY,
  })

  const autoCode = useMemo(() => {
    const existingCodes = (allEmployees.data?.items ?? []).map((e) => e.employeeCode)
    return nextSequentialCode('NV', existingCodes, 3, '-')
  }, [allEmployees.data])

  useEffect(() => {
    if (open) reset(employee ? toFormValues(employee) : { ...EMPTY, employeeCode: autoCode })
  }, [open, employee, autoCode, reset])

  const onSubmit = handleSubmit((values) =>
    save.mutate(
      { id: employee?.id, body: toPayload(values) },
      {
        onSuccess: () => {
          notify.success(employee ? 'Đã cập nhật nhân viên' : 'Đã thêm nhân viên')
          onClose()
        },
        onError: (err) => {
          if (!applyFieldErrors(err, setError)) notify.error(getErrorMessage(err))
        },
      },
    ),
  )

  const currentUnit = employee?.orgUnitId && employee.orgUnitName ? { id: employee.orgUnitId, name: employee.orgUnitName } : null
  const currentAccount =
    employee?.userId && employee.username
      ? { id: employee.userId, username: employee.username, fullName: employee.fullName }
      : null

  return (
    <SheetModal
      open={open}
      title={employee ? `Sửa nhân viên: ${employee.fullName}` : 'Thêm nhân viên'}
      okText="Lưu"
      confirmLoading={save.isPending}
      onOk={() => void onSubmit()}
      onCancel={onClose}
    >
      <SheetForm onSubmit={() => void onSubmit()}>
        <FormSection title="Thông tin" hint={employee ? undefined : 'Mã tự sinh, có thể sửa lại.'}>
          <FormInput control={control} name="fullName" label="Họ tên" required autoFocus={!employee} maxLength={150} placeholder="VD: Trần Thị Mai" />
          <FormInput control={control} name="employeeCode" label="Mã nhân viên" required maxLength={30} placeholder="Tự động sinh" />
          <FormInput control={control} name="jobTitle" label="Chức danh" maxLength={150} placeholder="VD: Bếp trưởng, Quản lý sảnh" />
          <FormField
            control={control}
            name="orgUnitId"
            label="Nhà hàng / phòng ban"
            render={(field) => (
              <OrgUnitPicker value={field.value as number | null} onChange={field.onChange} current={currentUnit} />
            )}
          />
        </FormSection>
        <FormSection title="Liên hệ">
          <FormInput control={control} name="phone" label="Số điện thoại" type="tel" maxLength={20} placeholder="VD: 0912345678" />
          <FormInput control={control} name="email" label="Email" type="email" maxLength={150} placeholder="VD: mai.tran@lotusgroup.vn" />
        </FormSection>
        <FormSection title="Tài khoản" hint="Không bắt buộc. Mỗi tài khoản chỉ liên kết với một nhân viên, tạo ở trang Người dùng.">
          <FormField
            control={control}
            name="userId"
            label="Tài khoản đăng nhập"
            render={(field) => (
              <UserPicker value={field.value as number | null} onChange={field.onChange} current={currentAccount} placeholder="Chọn tài khoản" />
            )}
          />
          <FormSwitch control={control} name="active" label="Đang làm việc" />
        </FormSection>
      </SheetForm>
    </SheetModal>
  )
}
