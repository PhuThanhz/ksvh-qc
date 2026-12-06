import { BgColorsOutlined, DownloadOutlined, LogoutOutlined, RightOutlined } from '@ant-design/icons'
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
  onTheme: () => void
  onInstall: () => void
  onLogout: () => void
}

function Row({ icon, tone, label, onClick }: { icon: ReactNode; tone: string; label: string; onClick: () => void }) {
  return (
    <button type="button" className="qc-account__row" onClick={onClick}>
      <span className={`qc-account__row-icon qc-account__row-icon--${tone}`}>{icon}</span>
      <span className="qc-account__row-label">{label}</span>
      <RightOutlined className="qc-account__row-chevron" />
    </button>
  )
}

/** Bảng tài khoản kiểu iOS trên /qc: thẻ hồ sơ, nhóm cài đặt có biểu tượng, nút đăng xuất tách riêng. */
export function QcAccountSheet({
  open,
  onClose,
  displayName,
  roleLabel,
  initial,
  showInstall,
  onTheme,
  onInstall,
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

      <div className="qc-account__profile">
        <div className="qc-account__avatar" aria-hidden>
          {initial}
        </div>
        <div className="qc-account__name">{displayName}</div>
        <div className="qc-account__role">{roleLabel}</div>
      </div>

      <div className="qc-account__group">
        <Row icon={<BgColorsOutlined />} tone="purple" label="Đổi chủ đề / Hình nền" onClick={onTheme} />
        {showInstall && <Row icon={<DownloadOutlined />} tone="blue" label="Cài ứng dụng lên máy" onClick={onInstall} />}
      </div>

      <button type="button" className="qc-account__logout" onClick={onLogout}>
        <LogoutOutlined /> Đăng xuất
      </button>
    </Popup>
  )
}
