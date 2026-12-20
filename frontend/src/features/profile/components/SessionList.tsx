import { DesktopOutlined, MobileOutlined } from '@ant-design/icons'
import { Button, Empty, Skeleton, Tag } from 'antd'
import { useState } from 'react'
import { useRevokeOtherSessions, useRevokeSession, useSessions } from '@/features/profile/hooks/useProfile'
import type { SessionInfo } from '@/features/profile/profile.types'
import { deviceLabel, isMobileDevice } from '@/features/profile/utils/device-label'
import { relativeTime } from '@/features/profile/utils/relative-time'
import { getErrorMessage } from '@/lib/http'
import { formatDateTime } from '@/utils/format-date'

export interface SessionListProps {
  /** Hộp xác nhận theo giao diện đang dùng (desktop: antd, /qc: antd-mobile). */
  confirm: (title: string, content: string) => Promise<boolean>
  notify: { success: (msg: string) => void; error: (msg: string) => void }
}

/** Số thiết bị hiện sẵn; còn lại bấm "Xem tất cả". */
const PREVIEW = 4
/** IP của chính máy chủ (chạy thử trên máy) không có ý nghĩa với người dùng. */
const LOOPBACK = new Set(['0:0:0:0:0:0:0:1', '::1', '127.0.0.1'])

const NOTE = 'Thiết bị đó sẽ phải đăng nhập lại (chậm nhất sau 30 phút).'

/** Danh sách thiết bị đang đăng nhập: đăng xuất từng máy hoặc mọi máy khác. */
export function SessionList({ confirm, notify }: SessionListProps) {
  const { data: sessions, isLoading, isError, error } = useSessions()
  const revoke = useRevokeSession()
  const revokeOthers = useRevokeOtherSessions()
  const [showAll, setShowAll] = useState(false)
  const others = (sessions ?? []).filter((s) => !s.current)

  const signOut = async (s: SessionInfo) => {
    if (!(await confirm(`Đăng xuất ${deviceLabel(s.userAgent)}?`, NOTE))) return
    revoke.mutate(s.id, {
      onSuccess: () => notify.success('Đã đăng xuất thiết bị'),
      onError: (err) => notify.error(getErrorMessage(err)),
    })
  }

  const signOutOthers = async () => {
    if (!(await confirm(`Đăng xuất ${others.length} thiết bị khác?`, `Chỉ giữ lại thiết bị bạn đang dùng. ${NOTE}`))) return
    revokeOthers.mutate(undefined, {
      onSuccess: (res) => notify.success(`Đã đăng xuất ${res.revoked} thiết bị khác`),
      onError: (err) => notify.error(getErrorMessage(err)),
    })
  }

  if (isLoading) return <Skeleton active paragraph={{ rows: 3 }} />
  if (isError) return <div className="profile-sessions__error">{getErrorMessage(error)}</div>
  if (!sessions?.length) return <Empty description="Không có phiên đăng nhập nào" />

  return (
    <div className="profile-sessions">
      {(showAll ? sessions : sessions.slice(0, PREVIEW)).map((s) => (
        <div key={s.id} className="profile-sessions__item">
          <span className="profile-sessions__icon" aria-hidden>
            {isMobileDevice(s.userAgent) ? <MobileOutlined /> : <DesktopOutlined />}
          </span>
          <div className="profile-sessions__body">
            <div className="profile-sessions__name">
              {deviceLabel(s.userAgent)}
              {s.current && <Tag color="green">Thiết bị này</Tag>}
            </div>
            <div className="profile-sessions__meta" title={`Đăng nhập lúc ${formatDateTime(s.signedInAt)}`}>
              {s.current ? 'Đang dùng' : `Hoạt động ${relativeTime(s.lastActiveAt).toLowerCase()}`}
              {s.ipAddress && !LOOPBACK.has(s.ipAddress) ? ` · IP ${s.ipAddress}` : ''}
            </div>
          </div>
          {!s.current && (
            <Button
              size="small"
              type="text"
              danger
              loading={revoke.isPending && revoke.variables === s.id}
              onClick={() => void signOut(s)}
            >
              Đăng xuất
            </Button>
          )}
        </div>
      ))}
      {!showAll && sessions.length > PREVIEW && (
        <Button block type="text" onClick={() => setShowAll(true)} style={{ marginTop: 12 }}>
          Xem tất cả {sessions.length} thiết bị
        </Button>
      )}
      {others.length > 0 && (
        <Button block type="text" danger loading={revokeOthers.isPending} onClick={() => void signOutOthers()} style={{ marginTop: 12 }}>
          Đăng xuất tất cả thiết bị khác
        </Button>
      )}
    </div>
  )
}
