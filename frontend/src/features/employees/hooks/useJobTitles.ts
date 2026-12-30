import { keepPreviousData, useMutation, useQuery, useQueryClient, queryOptions } from '@tanstack/react-query'
import { employeeKeys, jobTitleKeys } from '@/features/employees/api/employees.keys'
import { jobTitlesApi } from '@/features/employees/api/job-titles.api'
import type { JobTitleListParams, JobTitlePayload } from '@/features/employees/employees.types'
import type { Id } from '@/types/common.types'

export const jobTitlesQuery = (params: JobTitleListParams) => queryOptions({
  queryKey: jobTitleKeys.list(params),
  queryFn: () => jobTitlesApi.list(params),
})

export function useJobTitles(params: JobTitleListParams) {
  return useQuery({ ...jobTitlesQuery(params), placeholderData: keepPreviousData })
}

/** Đổi danh mục thì tên chức danh trong hồ sơ nhân viên cũng đổi theo. */
function useInvalidateJobTitles() {
  const qc = useQueryClient()
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: jobTitleKeys.all }),
      qc.invalidateQueries({ queryKey: employeeKeys.all }),
    ])
}

export function useSaveJobTitle() {
  const invalidate = useInvalidateJobTitles()
  return useMutation({
    mutationFn: ({ id, body }: { id?: Id; body: JobTitlePayload }) =>
      id === undefined ? jobTitlesApi.create(body) : jobTitlesApi.update(id, body),
    onSuccess: invalidate,
  })
}

export function useDeleteJobTitle() {
  const invalidate = useInvalidateJobTitles()
  return useMutation({ mutationFn: (id: Id) => jobTitlesApi.delete(id), onSuccess: invalidate })
}
