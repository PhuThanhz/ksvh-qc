import { useEffect } from 'react'
import type { UseFormSetValue } from 'react-hook-form'
import type { Criterion, CriterionGroup } from '@/features/criteria/criteria.types'
import type { CriterionFormValues } from '@/features/criteria/schemas/criteria.schema'

interface Options {
  /** Chỉ áp dụng khi đang thêm mới và người dùng chưa tự sửa ô thứ tự. */
  enabled: boolean
  group?: CriterionGroup
  criteria?: readonly Criterion[]
  setValue: UseFormSetValue<CriterionFormValues>
}

/** Thứ tự hiển thị mặc định nối tiếp cuối nhóm đang chọn (trước đây luôn là 1). */
export function useDefaultSortOrder({ enabled, group, criteria, setValue }: Options) {
  useEffect(() => {
    if (!enabled || !group) return
    const inGroup = (criteria ?? []).filter((c) => c.groupId === group.id)
    const last = Math.max(group.criterionCount, ...inGroup.map((c) => c.sortOrder))
    setValue('sortOrder', Math.min(last + 1, 9999), { shouldValidate: false })
  }, [enabled, group, criteria, setValue])
}
