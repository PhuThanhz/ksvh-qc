import { render, screen } from '@testing-library/react'
import { App } from 'antd'
import { describe, expect, it, vi } from 'vitest'
import { NotificationPreferenceModal } from './NotificationPreferenceModal'

const session = vi.hoisted(() => ({ roles: [] as string[] }))
vi.mock('@/features/auth', () => ({ useSession: () => ({ user: { roles: session.roles, permissions: [] } }) }))
vi.mock('@/features/notifications/hooks/useNotifications', () => ({
  useNotificationPreferences: () => ({ data: undefined, isLoading: false }),
  useUpdateNotificationPreferences: () => ({ isPending: false }),
}))
vi.mock('./PushDeviceCard', () => ({ PushDeviceCard: () => <p>Thiết bị</p> }))
vi.mock('./TelegramCard', () => ({ TelegramCard: () => <p>Mục Telegram</p> }))

describe('NotificationPreferenceModal', () => {
  it.each([['EXECUTIVE', false], ['STORE_MANAGER', true], ['KSVH_MANAGER', true]])(
    'vai trò %s thấy mục Telegram: %s', async (role, visible) => {
      session.roles = [role]
      render(<App><NotificationPreferenceModal open onClose={() => undefined} /></App>)
      expect(await screen.findByText('Thiết bị')).toBeInTheDocument()
      expect(screen.queryAllByText('Mục Telegram')).toHaveLength(visible ? 1 : 0)
    })
})
