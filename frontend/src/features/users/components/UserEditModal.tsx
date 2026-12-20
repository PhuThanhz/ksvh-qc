import { zodResolver } from '@hookform/resolvers/zod'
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
import { RestaurantAssignmentFields } from '@/features/users/components/RestaurantAssignmentFields'
import { RoleSelect } from '@/features/users/components/RoleSelect'
import { useUpdateUser } from '@/features/users/hooks/useUserMutations'
import { useUserRestaurantAssignment } from '@/features/users/hooks/useUserRestaurantAssignment'
import { useSaveUserAvatar } from '@/features/users/hooks/useSaveUserAvatar'
import { userUpdateSchema, type UserUpdateValues } from '@/features/users/schemas/user.schema'
import type { User } from '@/features/users/users.types'
import { applyFieldErrors, getErrorMessage } from '@/lib/http'

export interface UserEditModalProps {
  user?: User
  onClose: () => void
}

export function UserEditModal({ user, onClose }: UserEditModalProps) {
  const notify = useNotify()
  const update = useUpdateUser()
  const { control, handleSubmit, reset, setError } = useForm<UserUpdateValues>({
    resolver: zodResolver(userUpdateSchema),
    defaultValues: { fullName: '', email: '', roles: [], active: true },
  })

  const roles = useWatch({ control, name: 'roles' })
  const fullName = useWatch({ control, name: 'fullName' })
  const saveAvatar = useSaveUserAvatar()
  const [avatar, setAvatar] = useState<AvatarDraft>(null)
  const assignment = useUserRestaurantAssignment(user?.id, Boolean(user))

  useEffect(() => {
    if (user) reset({ fullName: user.fullName, email: user.email ?? '', roles: user.roles, active: user.active })
  }, [user, reset])

  const close = () => {
    setAvatar(null)
    onClose()
  }

  const onSubmit = handleSubmit((values) => {
    if (!user) return
    update.mutate(
      { id: user.id, body: values },
      {
        onSuccess: async () => {
          const failures: string[] = []
          await saveAvatar
            .mutateAsync({ userId: user.id, draft: avatar })
            .catch((err: unknown) => failures.push(`chưa lưu được ảnh đại diện: ${getErrorMessage(err)}`))
          await assignment
            .save(user.id, values.roles, false)
            .catch((err: unknown) => failures.push(`chưa gán được nhà hàng: ${getErrorMessage(err)}`))
          if (failures.length > 0) {
            notify.error(`Đã lưu thông tin người dùng nhưng ${failures.join('; ')}`)
            return
          }
          notify.success('Đã cập nhật người dùng')
          close()
        },
        onError: (err) => {
          if (!applyFieldErrors(err, setError)) notify.error(getErrorMessage(err))
        },
      },
    )
  })

  return (
    <SheetModal
      open={Boolean(user)}
      title={user ? `Sửa tài khoản: ${user.username}` : ''}
      width={880}
      okText="Lưu"
      confirmLoading={update.isPending || saveAvatar.isPending || assignment.saving || assignment.loading}
      onOk={() => void onSubmit()}
      onCancel={close}
    >
      <SheetForm stacked className="sheet-form--two-col" onSubmit={() => void onSubmit()}>
        <AvatarField name={fullName.trim()} caption={user?.username} avatarKey={user?.avatarKey} draft={avatar} onChange={setAvatar} />
        <FormSection grid title="Thông tin" hint="Email dùng để tự lấy lại mật khẩu khi quên; để trống sẽ xoá email.">
          <FormInput control={control} name="fullName" label="Họ tên" required maxLength={150} />
          <FormInput control={control} name="email" label="Email" type="email" maxLength={254} autoComplete="off" placeholder="VD: nguyen.van.a@congty.vn" />
        </FormSection>
        <FormSection grid title="Phân quyền" hint="Tắt hoạt động sẽ đăng xuất người đó ngay. Đổi vai trò có hiệu lực trong tối đa 30 phút.">
          <FormField
            control={control}
            name="roles"
            label="Vai trò"
            required
            render={(field) => <RoleSelect value={field.value as string[]} onChange={field.onChange} />}
          />
          {assignment.canManage && (
            <RestaurantAssignmentFields
              roles={roles}
              value={assignment.value}
              onChange={assignment.setValue}
              userId={user?.id}
              current={assignment.current}
            />
          )}
          <FormSwitch control={control} name="active" label="Đang hoạt động" />
        </FormSection>
      </SheetForm>
    </SheetModal>
  )
}
