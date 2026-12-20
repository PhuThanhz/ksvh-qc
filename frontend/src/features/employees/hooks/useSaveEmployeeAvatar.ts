import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { AvatarDraft } from '@/components/data-entry/AvatarField'
import { employeesApi } from '@/features/employees/api/employees.api'
import { employeeKeys } from '@/features/employees/api/employees.keys'
import { saveAvatarDraft } from '@/features/media'
import type { Id } from '@/types/common.types'

/** Lưu ảnh của nhân viên chưa có tài khoản (có tài khoản thì dùng useSaveUserAvatar). */
export function useSaveEmployeeAvatar() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ employeeId, draft }: { employeeId: Id; draft: AvatarDraft }) =>
      saveAvatarDraft(draft, {
        presign: (body) => employeesApi.presignAvatar(employeeId, body),
        update: (objectKey) => employeesApi.updateAvatar(employeeId, objectKey),
        remove: () => employeesApi.removeAvatar(employeeId),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: employeeKeys.all }),
  })
}
