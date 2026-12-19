import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { create } from 'zustand'
import { useNotificationStream } from './useNotificationStream'

const store = create<{ accessToken: string | null }>()(() => ({ accessToken: 't1' }))
let tokenSeq = 1
const refreshSession = vi.fn(() => {
  tokenSeq += 1
  const token = `t${tokenSeq}`
  store.setState({ accessToken: token })
  return Promise.resolve<string | null>(token)
})

vi.mock('@/features/auth', () => ({
  useSessionStore: (selector: (s: { accessToken: string | null }) => unknown) => store(selector),
  refreshSession: () => refreshSession(),
}))
vi.mock('@/features/notifications/hooks/useNotifications', () => ({ NOTIFICATION_KEYS: { all: ['notifications'] } }))
vi.mock('@/lib/http', () => ({ api: { defaults: { baseURL: '/api/v1' } } }))
vi.mock('@tanstack/react-query', () => ({ useQueryClient: () => ({ invalidateQueries: vi.fn() }) }))
vi.mock('react-router', () => ({ useNavigate: () => vi.fn() }))
vi.mock('antd', () => ({ App: { useApp: () => ({ notification: { info: vi.fn(), warning: vi.fn() } }) } }))

describe('useNotificationStream', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('401 → làm mới token đúng 1 lần; token mới vẫn 401 thì dừng, không lặp vô hạn', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 401 })))
    vi.stubGlobal('fetch', fetchMock)

    const { unmount } = renderHook(() => useNotificationStream())

    // Lần 1 với t1 → 401 → làm mới ra t2 → effect kết nối lại với t2 → 401 → dừng
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2))
    await new Promise((r) => setTimeout(r, 100))

    expect(refreshSession).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledTimes(2)
    const headers = (fetchMock.mock.calls as unknown as [string, RequestInit][]).map(
      ([, init]) => (init.headers as Record<string, string>).Authorization,
    )
    expect(headers).toEqual(['Bearer t1', 'Bearer t2'])
    unmount()
  })
})
