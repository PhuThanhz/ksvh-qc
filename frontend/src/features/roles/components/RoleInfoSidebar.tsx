import type { Control } from 'react-hook-form'
import { FormInput } from '@/components/data-entry/FormInput'
import { FormSection } from '@/components/data-entry/FormSection'
import { FormTextarea } from '@/components/data-entry/FormTextarea'
import type { Role } from '@/features/roles/roles.types'
import type { RoleFormValues } from '@/features/roles/schemas/role.schema'

interface RoleInfoSidebarProps {
  control: Control<RoleFormValues>
  role?: Role
  selectedCount: number
  totalPerms: number
}

/** Cột trái của form vai trò: tên, mã, mô tả và số quyền đã bật. */
export function RoleInfoSidebar({ control, role, selectedCount, totalPerms }: RoleInfoSidebarProps) {
  const codeHint = role?.systemRole ? 'Vai trò gốc của hệ thống: không đổi mã, không xoá.' : role ? undefined : 'Mã tự sinh theo tên, có thể sửa lại.'
  return (
    <div className="sheet-split__side">
      <FormSection title="Thông tin" hint={codeHint}>
        <FormInput control={control} name="name" label="Tên vai trò" required autoFocus={!role} placeholder="VD: Giám sát KSVH" maxLength={100} />
        <FormInput control={control} name="code" label="Mã vai trò" required disabled={Boolean(role)} placeholder="Tự động sinh" maxLength={50} />
        <FormTextarea
          control={control}
          name="description"
          label="Mô tả"
          placeholder="Phạm vi công việc của vai trò"
          maxLength={255}
          autoSize={{ minRows: 2, maxRows: 4 }}
        />
      </FormSection>
      <FormSection>
        <div className="sheet-row">
          <span className="sheet-row__text">Quyền đã bật</span>
          <span className="sheet-row__value">{selectedCount}/{totalPerms}</span>
        </div>
      </FormSection>
    </div>
  )
}
