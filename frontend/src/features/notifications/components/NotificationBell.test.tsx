import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { NotificationBell } from './NotificationBell'

const isMobile = vi.hoisted(() => ({ value: false }))
vi.mock('@/hooks/useIsMobile', () => ({ useIsMobile: () => isMobile.value }))
vi.mock('@/features/notifications/hooks/useNotifications', () => ({ useUnreadCount: () => ({ data: { unreadCount: 3 } }) }))
vi.mock('@/features/notifications/hooks/useNotificationStream', () => ({ useNotificationStream: () => true }))
vi.mock('./NotificationList', () => ({ NotificationList: () => <p>Danh sách thông báo</p> }))

describe('NotificationBell', () => {
  afterEach(() => { isMobile.value = false })

  it.each([['máy tính', false], ['điện thoại', true]])('bấm chuông thì mở danh sách trên %s', async (_, mobile) => {
    isMobile.value = mobile
    render(<NotificationBell />)
    expect(screen.queryByText('Danh sách thông báo')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Thông báo' }))
    expect(await screen.findByText('Danh sách thông báo')).toBeInTheDocument()
  })
})
