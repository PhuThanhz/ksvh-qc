import { zodResolver } from '@hookform/resolvers/zod'
import { Form } from 'antd'
import { useEffect, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { AvatarField, type AvatarDraft } from '@/components/data-entry/AvatarField'
import { SheetForm } from '@/components/data-entry/SheetForm'
import { FormSection } from '@/components/data-entry/FormSection'
import { SheetModal } from '@/components/feedback/SheetModal'
import { FormField } from '@/components/data-entry/FormField'
import { FormInput } from '@/components/data-entry/FormInput'
import { FormSwitch } from '@/components/data-entry/FormSwitch'
import { useNotify } from '@/components/feedback/useNotify'
import { EmployeeAccountPicker, useEmployeeAccount, type Employee } from '@/features/employees'
import { RestaurantAssignmentFields } from '@/features/users/components/RestaurantAssignmentFields'
import { RoleSelect } from '@/features/users/components/RoleSelect'
import { useCreateUser } from '@/features/users/hooks/useUserMutations'
import { useUserRestaurantAssignment } from '@/features/users/hooks/useUserRestaurantAssignment'
import { useSaveUserAvatar } from '@/features/users/hooks/useSaveUserAvatar'
import { userCreateSchema, type UserCreateValues } from '@/features/users/schemas/user.schema'
import { applyFieldErrors, getErrorMessage } from '@/lib/http'
import { PERMISSIONS, usePermission } from '@/permissions'

const FORM_WIDTH = 880
const EMPTY: UserCreateValues = { username: '', fullName: '', email: '', password: '', roles: [], active: true }

export function UserCreateModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const notify = useNotify()
  const create = useCreateUser()
  const { control, handleSubmit, reset, setError, setValue } = useForm<UserCreateValues>({
    resolver: zodResolver(userCreateSchema),
    defaultValues: EMPTY,
  })

  const roles = useWatch({ control, name: 'roles' })
  const fullName = useWatch({ control, name: 'fullName' })
  const username = useWatch({ control, name: 'username' })
  const saveAvatar = useSaveUserAvatar()
  const [avatar, setAvatar] = useState<AvatarDraft>(null)
  const assignment = useUserRestaurantAssignment(undefined, open)

  const { can } = usePermission()
  const canLinkEmployee = can(PERMISSIONS.EMPLOYEE.MANAGE)
  const { linkAccount } = useEmployeeAccount()
  const [employee, setEmployee] = useState<Employee | null>(null)

  useEffect(() => {
    if (open) reset(EMPTY)
  }, [open, reset])

  const close = () => {
    setEmployee(null)
    setAvatar(null)
    onClose()
  }

  const onPickEmployee = (picked: Employee | null) => {
    setEmployee(picked)
    if (!picked) return
    setValue('fullName', picked.fullName, { shouldValidate: true })
    setValue('email', picked.email ?? '', { shouldValidate: true })
  }

  const onSubmit = handleSubmit((values) =>
    create.mutate(values, {
      onSuccess: async (u) => {
        const failures: string[] = []
        if (employee) {
          await linkAccount(employee, u.id).catch((err: unknown) =>
            failures.push(`chưa gắn được vào hồ sơ nhân viên: ${getErrorMessage(err)}`),
          )
        }
        await saveAvatar
          .mutateAsync({ userId: u.id, draft: avatar })
          .catch((err: unknown) => failures.push(`chưa lưu được ảnh đại diện: ${getErrorMessage(err)}`))
        await assignment
          .save(u.id, values.roles, true)
          .catch((err: unknown) => failures.push(`chưa gán được nhà hàng: ${getErrorMessage(err)}`))
        if (failures.length === 0) notify.success(`Đã tạo tài khoản ${u.username}`)
        else notify.error(`Đã tạo tài khoản ${u.username} nhưng ${failures.join('; ')}`)
        close()
      },
      onError: (err) => {
        if (!applyFieldErrors(err, setError)) notify.error(getErrorMessage(err))
      },
    }),
  )

  return (
    <SheetModal
      open={open}
      title="Thêm tài khoản"
      width={FORM_WIDTH}
      okText="Lưu"
      confirmLoading={create.isPending || saveAvatar.isPending || assignment.saving}
      onOk={() => void onSubmit()}
      onCancel={close}
    >
      <SheetForm stacked className="sheet-form--two-col" onSubmit={() => void onSubmit()}>
        <AvatarField name={fullName.trim()} caption={username} avatarKey={employee?.avatarKey} draft={avatar} onChange={setAvatar} />
        {canLinkEmployee && (
          <FormSection
            title="Nhân viên"
            hint="Không bắt buộc. Chọn nhân viên để điền sẵn họ tên, email và gắn tài khoản vào hồ sơ."
          >
            <Form.Item label="Hồ sơ nhân viên">
              <EmployeeAccountPicker value={employee} onChange={onPickEmployee} />
            </Form.Item>
          </FormSection>
        )}
        <FormSection grid title="Thông tin đăng nhập" hint="Email không bắt buộc, dùng để tự lấy lại mật khẩu khi quên. Mật khẩu tối thiểu 8 ký tự, có cả chữ và số.">
          <FormInput control={control} name="fullName" label="Họ tên" required autoFocus maxLength={150} placeholder="VD: Nguyễn Văn A" />
          <FormInput control={control} name="email" label="Email" type="email" maxLength={254} autoComplete="off" placeholder="VD: nguyen.van.a@congty.vn" />
          <FormInput control={control} name="username" label="Tên đăng nhập" required autoComplete="off" maxLength={50} placeholder="VD: nguyen.van.a" />
          <FormInput control={control} name="password" label="Mật khẩu ban đầu" type="password" required autoComplete="new-password" />
        </FormSection>
        <FormSection grid title="Phân quyền">
          <FormField
            control={control}
            name="roles"
            label="Vai trò"
            required
            render={(field) => <RoleSelect value={field.value as string[]} onChange={field.onChange} />}
          />
          {assignment.canManage && (
            <RestaurantAssignmentFields roles={roles} value={assignment.value} onChange={assignment.setValue} />
          )}
          <FormSwitch control={control} name="active" label="Đang hoạt động" />
        </FormSection>
      </SheetForm>
    </SheetModal>
  )
}
