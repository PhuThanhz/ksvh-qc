import { PictureOutlined, DashboardOutlined, DownloadOutlined, KeyOutlined, RightOutlined } from '@ant-design/icons'
import { Popup } from 'antd-mobile'
import type { ReactNode } from 'react'
import { UserAvatar } from '@/components/data-display/UserAvatar'

interface Props {
  open: boolean
  onClose: () => void
  displayName: string
  roleLabel: string
  initial: string
  avatarKey?: string | null
  /** Ẩn mục cài app khi đã chạy ở chế độ app (standalone). */
  showInstall: boolean
  onProfile: () => void
  onTheme: () => void
  onChangePassword: () => void
  onInstall: () => void
  /** Có khi người dùng được vào dashboard /admin. */
  onOpenAdmin?: () => void
  onLogout: () => void
}

interface RowProps {
  icon: ReactNode
  tone: 'purple' | 'gray' | 'blue' | 'indigo'
  label: string
  onClick: () => void
}

function Row({ icon, tone, label, onClick }: RowProps) {
  return (
    <button type="button" className="qc-account__row" onClick={onClick}>
      <span className={`qc-account__row-icon qc-account__row-icon--${tone}`} aria-hidden="true">{icon}</span>
      <span className="qc-account__row-label">{label}</span>
      <RightOutlined className="qc-account__chevron" aria-hidden="true" />
    </button>
  )
}

/** Bảng tài khoản trên /qc theo kiểu Cài đặt của iOS: thẻ hồ sơ, một nhóm hàng, rồi Đăng xuất. */
export function QcAccountSheet({
  open,
  onClose,
  displayName,
  roleLabel,
  initial,
  avatarKey,
  showInstall,
  onProfile,
  onTheme,
  onChangePassword,
  onInstall,
  onOpenAdmin,
  onLogout,
}: Props) {
  return (
    <Popup
      visible={open}
      onMaskClick={onClose}
      onClose={onClose}
      showCloseButton={false}
      bodyClassName="qc-account"
      destroyOnClose
    >
      <div className="qc-account__handle" aria-hidden />

      <button type="button" className="qc-account__card" onClick={onProfile} aria-label="Xem hồ sơ cá nhân">
        <UserAvatar avatarKey={avatarKey} initial={initial} className="qc-account__avatar" />
        <span className="qc-account__meta">
          <span className="qc-account__name">{displayName}</span>
          <span className="qc-account__role">{roleLabel}</span>
        </span>
        <RightOutlined className="qc-account__chevron" aria-hidden="true" />
      </button>

      <div className="qc-account__group">
        <Row icon={<PictureOutlined />} tone="purple" label="Hình nền" onClick={onTheme} />
        <Row icon={<KeyOutlined />} tone="gray" label="Đổi mật khẩu" onClick={onChangePassword} />
        {showInstall && <Row icon={<DownloadOutlined />} tone="blue" label="Cài ứng dụng lên máy" onClick={onInstall} />}
        {onOpenAdmin && <Row icon={<DashboardOutlined />} tone="indigo" label="Cổng quản trị" onClick={onOpenAdmin} />}
      </div>

      <button type="button" className="qc-account__logout" onClick={onLogout}>
        Đăng xuất
      </button>
    </Popup>
  )
}
