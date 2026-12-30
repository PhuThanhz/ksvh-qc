import { CalendarOutlined, CheckSquareOutlined, ToolOutlined } from '@ant-design/icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Tag } from 'antd'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { notificationsApi } from '@/features/notifications/api/notification.api'
import { TelegramConnectModal } from '@/features/notifications/components/TelegramConnectModal'
import { telegramGroupsQuery } from '@/features/notifications/hooks/telegram-groups.query'
import type { TelegramGroupPurpose, TelegramGroupStatusResponse } from '@/features/notifications/notification.types'
import { useConfirm } from '@/hooks/useConfirm'
import { useNotify } from '@/hooks/useNotify'
import { getErrorMessage } from '@/lib/http'
import { formatDateTime } from '@/utils/format-date'

const DETAILS: Record<TelegramGroupPurpose, { icon: ReactNode; members: string; schedule: string; sends: string }> = {
  ASSIGNMENT: {
    icon: <CalendarOutlined />,
    members: 'Trưởng nhóm, Chuyên viên',
    schedule: '07:30 mỗi ngày',
    sends: 'Lịch kiểm tra hôm nay và phiếu trễ hạn.',
  },
  APPROVAL: {
    icon: <CheckSquareOutlined />,
    members: 'Trưởng nhóm, Quản lý KSVH',
    schedule: 'Ngay khi phát sinh',
    sends: 'Kế hoạch chờ duyệt, khiếu nại mới và khiếu nại cần họp.',
  },
  REMEDIATION: {
    icon: <ToolOutlined />,
    members: 'OBM, Quản lý KSVH',
    schedule: '08:00 mỗi ngày',
    sends: 'Lỗi quá hạn và lỗi đến hạn ngày mai. Lỗi M4 báo ngay.',
  },
}

/** Thẻ một nhóm Telegram: nội dung được gửi, trạng thái và các việc kết nối / gửi thử / kết nối lại / ngắt. */
export function TelegramGroupCard({ group }: { group: TelegramGroupStatusResponse }) {
  const { purpose, name, connected, available } = group
  const details = DETAILS[purpose]
  const titleId = useId()
  const notify = useNotify()
  const confirm = useConfirm()
  const queryClient = useQueryClient()
  const refresh = () => queryClient.invalidateQueries({ queryKey: telegramGroupsQuery.queryKey })
  /** Mã hết hạn khi hộp đang mở → giữ hộp để người dùng tạo mã mới. */
  const [expired, setExpired] = useState(false)

  const createLink = useMutation({ mutationFn: () => notificationsApi.telegramGroupLink(purpose), onError: refresh })
  const sendTest = useMutation({ mutationFn: () => notificationsApi.telegramGroupTest(purpose), onSettled: refresh })
  const unlink = useMutation({
    mutationFn: () => notificationsApi.telegramGroupUnlink(purpose),
    // Ghi ngay vào bộ nhớ đệm: luồng kết nối lại không được nhầm kết nối cũ là kết nối mới
    onSuccess: () => queryClient.setQueryData<TelegramGroupStatusResponse[]>(telegramGroupsQuery.queryKey, (groups) =>
      groups?.map((g) => (g.purpose === purpose ? { ...g, connected: false } : g))),
    onSettled: refresh,
  })
  const { data: link, reset } = createLink
  const waiting = Boolean(link) && !connected
  const sawWaiting = useRef(false)

  useQuery({ ...telegramGroupsQuery, enabled: waiting, refetchInterval: waiting ? 2500 : false, refetchOnWindowFocus: 'always' })

  useEffect(() => {
    if (!link) {
      sawWaiting.current = false
      return
    }
    if (connected) {
      // Vừa ngắt để kết nối lại: `connected` có thể còn là của nhóm cũ → đợi thấy "chưa kết nối" trước đã
      if (!sawWaiting.current) return
      // Kết nối xong trong lúc hộp mã đang mở → xoá mã (hộp tự đóng) và báo
      reset()
      notify.success(`Đã kết nối ${name}`)
      return
    }
    sawWaiting.current = true
    const timer = window.setTimeout(() => {
      setExpired(true)
      reset()
    }, Math.max(0, new Date(link.expiresAt).getTime() - Date.now()))
    return () => window.clearTimeout(timer)
  }, [connected, link, name, notify, reset])

  const close = () => {
    setExpired(false)
    reset()
  }

  const connect = async () => {
    setExpired(false)
    try {
      await createLink.mutateAsync()
    } catch (err) {
      notify.error(getErrorMessage(err))
    }
  }

  const test = async () => {
    try {
      await sendTest.mutateAsync()
      notify.success(`Đã gửi tin thử tới ${name}`)
    } catch (err) {
      notify.error(getErrorMessage(err))
    }
  }

  const reconnect = async () => {
    const ok = await confirm({
      title: `Kết nối lại ${name}?`,
      content: 'Nhóm hiện tại sẽ ngắt ngay, rồi bạn quét mã để chọn nhóm. Nếu dừng giữa chừng, nhóm ở trạng thái chưa kết nối.',
      okText: 'Kết nối lại',
    })
    if (!ok) return
    try {
      await unlink.mutateAsync()
    } catch (err) {
      notify.error(getErrorMessage(err))
      return
    }
    await connect()
  }

  const disconnect = async () => {
    const ok = await confirm({
      title: `Ngắt kết nối ${name}?`,
      content: 'Nhóm sẽ không nhận thông báo nữa. Bạn có thể kết nối lại bất cứ lúc nào.',
      okText: 'Ngắt kết nối',
      danger: true,
    })
    if (!ok) return
    try {
      await unlink.mutateAsync()
      notify.success(`Đã ngắt kết nối ${name}`)
    } catch (err) {
      notify.error(getErrorMessage(err))
    }
  }

  const busy = sendTest.isPending || unlink.isPending || createLink.isPending

  return (
    <section className="tg-card" aria-labelledby={titleId}>
      <header className="tg-card__head">
        <span className={`tg-card__icon tg-card__icon--${purpose.toLowerCase()}`} aria-hidden>{details.icon}</span>
        <h2 id={titleId}>{name}</h2>
        <Tag color={connected ? 'success' : group.botRemoved ? 'warning' : 'default'}>
          {connected ? 'Đã kết nối' : group.botRemoved ? 'Bot bị xoá khỏi nhóm' : 'Chưa kết nối'}
        </Tag>
      </header>

      <p className="tg-card__sends">{details.sends}</p>

      <dl className="tg-card__rows">
        <div><dt>Lịch gửi</dt><dd>{details.schedule}</dd></div>
        <div><dt>Thành viên</dt><dd>{details.members}</dd></div>
        <div><dt>Nhóm Telegram</dt><dd>{(connected && group.title) || '—'}</dd></div>
        <div><dt>Gửi gần nhất</dt><dd>{group.lastSuccessAt ? formatDateTime(group.lastSuccessAt) : '—'}</dd></div>
      </dl>

      <footer className="tg-card__actions">
        {connected ? (
          <>
            <Button disabled={!available || busy} loading={sendTest.isPending} onClick={() => void test()}>Gửi thử</Button>
            <Button disabled={!available || busy} onClick={() => void reconnect()}>Kết nối lại</Button>
            <Button className="tg-card__disconnect" disabled={busy} loading={unlink.isPending} onClick={() => void disconnect()}>
              Ngắt kết nối
            </Button>
          </>
        ) : (
          <Button type="primary" disabled={!available || busy} loading={createLink.isPending} onClick={() => void connect()}>
            {group.botRemoved ? 'Kết nối lại' : 'Kết nối'}
          </Button>
        )}
      </footer>

      <TelegramConnectModal
        open={waiting || createLink.isPending || (expired && !connected)}
        name={name}
        link={link}
        creating={createLink.isPending}
        onRenew={() => void connect()}
        onClose={close}
      />
    </section>
  )
}
