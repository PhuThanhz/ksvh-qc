import { keepPreviousData, useQuery, queryOptions } from '@tanstack/react-query'
import { usersApi } from '@/features/users/api/users.api'
import { userKeys } from '@/features/users/api/users.keys'
import type { UserListParams } from '@/features/users/users.types'

export const usersQuery = (params: UserListParams) => queryOptions({
  queryKey: userKeys.list(params),
  queryFn: () => usersApi.list(params),
})

export function useUsers(params: UserListParams, enabled = true) {
  return useQuery({ ...usersQuery(params), placeholderData: keepPreviousData, enabled })
}
