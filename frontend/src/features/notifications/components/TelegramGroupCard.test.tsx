import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { App } from 'antd'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { notificationsApi } from '@/features/notifications/api/notification.api'
import { TelegramGroupCard } from '@/features/notifications/components/TelegramGroupCard'
import { telegramGroupsQuery } from '@/features/notifications/hooks/telegram-groups.query'
import type { TelegramGroupStatusResponse } from '@/features/notifications/notification.types'

vi.mock('@/features/notifications/api/notification.api', () => ({
  notificationsApi: { telegramGroups: vi.fn(), telegramGroupLink: vi.fn(), telegramGroupTest: vi.fn(), telegramGroupUnlink: vi.fn() },
}))

const api = vi.mocked(notificationsApi)
let group: TelegramGroupStatusResponse

function Card() {
  const { data } = useQuery({ ...telegramGroupsQuery, queryFn: () => notificationsApi.telegramGroups() })
  return data?.[0] ? <TelegramGroupCard group={data[0]} /> : null
}

async function show(patch: Partial<TelegramGroupStatusResponse>) {
  group = {
    purpose: 'ASSIGNMENT', name: 'KSVH Phân công', available: true, connected: true, botRemoved: false,
    title: 'Nhóm A', linkedAt: null, lastSuccessAt: null, ...patch,
  }
  api.telegramGroups.mockImplementation(async () => [{ ...group }])
  api.telegramGroupUnlink.mockImplementation(async () => { group.connected = false })
  api.telegramGroupLink.mockResolvedValue({ url: 'https://t.me/bot?startgroup=x', expiresAt: new Date(Date.now() + 600_000).toISOString() })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><App><Card /></App></QueryClientProvider>)
  await screen.findByText('KSVH Phân công')
}

const button = (name: string) => screen.getByRole('button', { name })
const confirmOk = async (name: string) => {
  await screen.findAllByText(`${name} KSVH Phân công?`)
  fireEvent.click(screen.getAllByRole('button', { name }).at(-1)!)
}

describe('TelegramGroupCard', () => {
  beforeEach(() => vi.clearAllMocks())

  it('chỉ ngắt kết nối sau khi người dùng xác nhận', async () => {
    await show({})
    fireEvent.click(button('Ngắt kết nối'))
    await screen.findAllByText('Ngắt kết nối KSVH Phân công?')
    expect(api.telegramGroupUnlink).not.toHaveBeenCalled()
    await confirmOk('Ngắt kết nối')
    await screen.findByText('Chưa kết nối')
    expect(api.telegramGroupLink).not.toHaveBeenCalled()
  })

  it('kết nối lại: ngắt nhóm cũ rồi hiện mã, đóng hộp khi nhóm mới đã vào', async () => {
    await show({})
    fireEvent.click(button('Kết nối lại'))
    await confirmOk('Kết nối lại')
    await screen.findByText('Mở Telegram trên máy này')
    expect(api.telegramGroupUnlink).toHaveBeenCalledOnce()
    expect(screen.queryByText('Đã kết nối KSVH Phân công')).toBeNull()

    group.connected = true
    expect(await screen.findByText('Đã kết nối KSVH Phân công', {}, { timeout: 4000 })).toBeTruthy()
    expect(screen.getByText('Đã kết nối')).toBeTruthy()
  }, 12_000)

  it('bot đang tắt: vẫn ngắt được, không cho gửi thử hay kết nối lại', async () => {
    await show({ available: false })
    expect(button('Gửi thử')).toHaveProperty('disabled', true)
    expect(button('Kết nối lại')).toHaveProperty('disabled', true)
    expect(button('Ngắt kết nối')).toHaveProperty('disabled', false)
  })
})
