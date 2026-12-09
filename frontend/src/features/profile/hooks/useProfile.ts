import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { profileApi } from '@/features/profile/api/profile.api'
import { profileKeys } from '@/features/profile/api/profile.keys'
import type { ProfileResponse } from '@/features/profile/profile.types'

export function useProfile() {
  return useQuery({ queryKey: profileKeys.detail(), queryFn: profileApi.get })
}

function useSetProfile() {
  const queryClient = useQueryClient()
  return (profile: ProfileResponse) => queryClient.setQueryData(profileKeys.detail(), profile)
}

export function useRequestEmailChange() {
  return useMutation({ mutationFn: profileApi.requestEmailChange })
}

export function useConfirmEmailChange() {
  const setProfile = useSetProfile()
  return useMutation({ mutationFn: profileApi.confirmEmailChange, onSuccess: setProfile })
}

export function useUpdatePhone() {
  const setProfile = useSetProfile()
  return useMutation({ mutationFn: profileApi.updatePhone, onSuccess: setProfile })
}

export function useSessions() {
  return useQuery({ queryKey: profileKeys.sessions(), queryFn: profileApi.sessions })
}

export function useRevokeSession() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: profileApi.revokeSession,
    onSettled: () => queryClient.invalidateQueries({ queryKey: profileKeys.sessions() }),
  })
}

export function useRevokeOtherSessions() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: profileApi.revokeOtherSessions,
    onSettled: () => queryClient.invalidateQueries({ queryKey: profileKeys.sessions() }),
  })
}
