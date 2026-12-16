import { BgColorsOutlined, DashboardOutlined, DownloadOutlined, IdcardOutlined, KeyOutlined, LogoutOutlined, RightOutlined } from '@ant-design/icons'
import { Popup } from 'antd-mobile'
import type { ReactNode } from 'react'

interface Props {
  open: boolean
  onClose: () => void
  displayName: string
  roleLabel: string
  initial: string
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

interface TileProps {
  icon: ReactNode
  tone: 'green' | 'purple' | 'amber' | 'blue' | 'indigo'
  label: string
  sub: string
  onClick: () => void
}

function Tile({ icon, tone, label, sub, onClick }: TileProps) {
  return (
    <button type="button" className="qc-account__tile" onClick={onClick}>
      <span className={`qc-account__tile-icon qc-account__tile-icon--${tone}`}>{icon}</span>
      <span className="qc-account__tile-title">{label}</span>
      <span className="qc-account__tile-sub">{sub}</span>
    </button>
  )
}

/** Bảng tài khoản kiểu Apple ID trên /qc: thẻ hồ sơ nổi bật + lưới phím tắt 2 cột + nút đăng xuất. */
export function QcAccountSheet({
  open,
  onClose,
  displayName,
  roleLabel,
  initial,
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
        <div className="qc-account__avatar" aria-hidden>
          {initial}
          <span className="qc-account__online" />
        </div>
        <div className="qc-account__meta">
          <div className="qc-account__name">{displayName}</div>
          <span className="qc-account__role-pill">{roleLabel}</span>
        </div>
        <RightOutlined className="qc-account__card-chevron" />
      </button>

      <div className="qc-account__grid">
        <Tile icon={<IdcardOutlined />} tone="green" label="Hồ sơ cá nhân" sub="Thông tin & thiết bị" onClick={onProfile} />
        <Tile icon={<BgColorsOutlined />} tone="purple" label="Giao diện & Nền" sub="Đổi chủ đề hiển thị" onClick={onTheme} />
        <Tile icon={<KeyOutlined />} tone="amber" label="Đổi mật khẩu" sub="Bảo mật tài khoản" onClick={onChangePassword} />
        {showInstall && (
          <Tile icon={<DownloadOutlined />} tone="blue" label="Cài ứng dụng" sub="Mở nhanh ngoài màn hình" onClick={onInstall} />
        )}
        {onOpenAdmin && (
          <Tile icon={<DashboardOutlined />} tone="indigo" label="Dashboard quản trị" sub="Chuyển sang /admin" onClick={onOpenAdmin} />
        )}
      </div>

      <button type="button" className="qc-account__logout" onClick={onLogout}>
        <LogoutOutlined /> Đăng xuất tài khoản
      </button>
    </Popup>
  )
}
