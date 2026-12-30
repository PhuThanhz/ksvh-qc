import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useMemo, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { AvatarField, type AvatarDraft } from '@/components/data-entry/AvatarField'
import { SheetForm } from '@/components/data-entry/SheetForm'
import { FormSection } from '@/components/data-entry/FormSection'
import { SheetModal } from '@/components/feedback/SheetModal'
import { FormField } from '@/components/data-entry/FormField'
import { FormInput } from '@/components/data-entry/FormInput'
import { FormSwitch } from '@/components/data-entry/FormSwitch'
import { useNotify } from '@/components/feedback/useNotify'
import { JobTitlePicker } from '@/features/employees/components/JobTitlePicker'
import type { Employee, EmployeePayload } from '@/features/employees/employees.types'
import { useEmployees, useSaveEmployee } from '@/features/employees/hooks/useEmployees'
import { useSaveEmployeeAvatar } from '@/features/employees/hooks/useSaveEmployeeAvatar'
import { employeeSchema, type EmployeeFormValues } from '@/features/employees/schemas/employee.schema'
import { OrgUnitPicker } from '@/features/organizations'
import { UserPicker, useSaveUserAvatar } from '@/features/users'
import { applyFieldErrors, getErrorMessage } from '@/lib/http'
import { PERMISSIONS, usePermission } from '@/permissions'
import { nextSequentialCode } from '@/utils/auto-code'

const EMPTY: EmployeeFormValues = {
  employeeCode: '',
  fullName: '',
  jobTitleId: null,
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
    jobTitleId: e.jobTitleId,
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
    jobTitleId: v.jobTitleId ?? undefined,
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
  const allEmployees = useEmployees({ page: 0, size: 100 }, open)
  const { control, handleSubmit, reset, setError } = useForm<EmployeeFormValues>({
    resolver: zodResolver(employeeSchema),
    defaultValues: EMPTY,
  })

  const [fullName, employeeCode, userId] = useWatch({ control, name: ['fullName', 'employeeCode', 'userId'] })
  const { can } = usePermission()
  const saveUserAvatar = useSaveUserAvatar()
  const saveEmployeeAvatar = useSaveEmployeeAvatar()
  const [avatar, setAvatar] = useState<AvatarDraft>(null)
  // Có tài khoản thì ảnh thuộc về tài khoản, cần quyền quản lý người dùng để đổi
  const avatarLock =
    userId && !can(PERMISSIONS.USER.MANAGE) ? 'Nhân viên tự đổi ảnh ở trang Hồ sơ cá nhân.' : undefined
  // Vừa chọn tài khoản cho hồ sơ chưa có: ảnh hồ sơ sẽ đi theo. Đổi hoặc gỡ tài khoản thì ảnh ở lại tài khoản cũ.
  const avatarKey = employee && (!employee.userId || employee.userId === userId) ? employee.avatarKey : null

  const close = () => {
    setAvatar(null)
    onClose()
  }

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
        onSuccess: async (saved) => {
          const done = employee ? 'Đã cập nhật nhân viên' : 'Đã thêm nhân viên'
          try {
            if (!values.userId) await saveEmployeeAvatar.mutateAsync({ employeeId: saved.id, draft: avatar })
            else if (!avatarLock) await saveUserAvatar.mutateAsync({ userId: values.userId, draft: avatar })
            notify.success(done)
          } catch (err) {
            notify.error(`${done} nhưng chưa lưu được ảnh đại diện: ${getErrorMessage(err)}`)
          }
          close()
        },
        onError: (err) => {
          if (!applyFieldErrors(err, setError)) notify.error(getErrorMessage(err))
        },
      },
    ),
  )

  const currentUnit = employee?.orgUnitId && employee.orgUnitName ? { id: employee.orgUnitId, name: employee.orgUnitName } : null
  const currentTitle = employee?.jobTitleId && employee.jobTitle ? { id: employee.jobTitleId, name: employee.jobTitle } : null
  /** Chức danh gõ tay từ trước khi có danh mục, giữ lại tới khi chọn chức danh mới. */
  const typedTitle = employee && !employee.jobTitleId ? employee.jobTitle : null
  const currentAccount =
    employee?.userId && employee.username
      ? { id: employee.userId, username: employee.username, fullName: employee.fullName }
      : null

  return (
    <SheetModal
      open={open}
      title={employee ? `Sửa nhân viên: ${employee.fullName}` : 'Thêm nhân viên'}
      width={880}
      okText="Lưu"
      confirmLoading={save.isPending || saveUserAvatar.isPending || saveEmployeeAvatar.isPending}
      onOk={() => void onSubmit()}
      onCancel={close}
    >
      <SheetForm stacked className="sheet-form--two-col" onSubmit={() => void onSubmit()}>
        <AvatarField
          name={fullName.trim()}
          caption={employeeCode}
          avatarKey={avatarKey}
          draft={avatar}
          onChange={setAvatar}
          disabledReason={avatarLock}
        />
        <FormSection grid title="Thông tin" hint={employee ? undefined : 'Mã tự sinh, có thể sửa lại.'}>
          <FormInput control={control} name="fullName" label="Họ tên" required autoFocus={!employee} maxLength={150} placeholder="VD: Trần Thị Mai" />
          <FormInput control={control} name="employeeCode" label="Mã nhân viên" required maxLength={30} placeholder="Tự động sinh" />
          <FormField
            control={control}
            name="jobTitleId"
            label="Chức danh"
            extra={typedTitle ? `Đang ghi tay: "${typedTitle}". Chọn trong danh mục để thay.` : undefined}
            render={(field) => (
              <JobTitlePicker value={field.value as number | null} onChange={field.onChange} current={currentTitle} />
            )}
          />
          <FormField
            control={control}
            name="orgUnitId"
            label="Nhà hàng / phòng ban"
            render={(field) => (
              <OrgUnitPicker value={field.value as number | null} onChange={field.onChange} current={currentUnit} />
            )}
          />
        </FormSection>
        <FormSection grid title="Liên hệ">
          <FormInput control={control} name="phone" label="Số điện thoại" type="tel" maxLength={20} placeholder="VD: 0912345678" />
          <FormInput control={control} name="email" label="Email" type="email" maxLength={150} placeholder="VD: mai.tran@lotusgroup.vn" />
        </FormSection>
        <FormSection grid title="Tài khoản" hint="Không bắt buộc. Mỗi tài khoản chỉ liên kết với một nhân viên, tạo ở trang Người dùng.">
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
