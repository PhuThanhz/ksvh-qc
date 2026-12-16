import { BgColorsOutlined, UpOutlined, IdcardOutlined, KeyOutlined, LogoutOutlined, MobileOutlined } from '@ant-design/icons'
import { Avatar, Dropdown, Flex, Tooltip } from 'antd'
import React, { lazy, Suspense, useState } from 'react'
import { useNavigate } from 'react-router'
import type { LayoutUser } from '@/components/layout/menu.types'
import { SidebarProfileItem as FlyoutItem } from '@/components/layout/SidebarProfileItem'
import { ROUTES } from '@/constants/routes'
import { roleLabel } from '@/permissions'
import { cleanDisplayName } from '@/utils/greeting'

const ThemeModal = lazy(() => import('@/features/theme').then((m) => ({ default: m.ThemeModal })))
const ChangePasswordModal = lazy(() => import('@/features/auth').then((m) => ({ default: m.ChangePasswordModal })))

export interface SidebarProfileProps {
  user: LayoutUser | null
  onLogout: () => void
  loggingOut?: boolean
  collapsed: boolean
  /** Có khi người dùng được vào giao diện chấm /qc. */
  onOpenQc?: () => void
}

function initialsOf(fullName?: string): string {
  const clean = cleanDisplayName(fullName)
  if (!clean) return 'U'
  const parts = clean.trim().split(/\s+/)
  const last = parts[parts.length - 1]
  return (last?.[0] ?? 'U').toUpperCase()
}

function getPrimaryRoleLabel(roles?: readonly string[]): string {
  if (!roles || roles.length === 0) return 'Người dùng'
  if (roles.includes('SYSTEM_ADMIN')) return 'Quản trị hệ thống'
  if (roles.includes('BUSINESS_ADMIN')) return 'Quản trị nghiệp vụ'
  if (roles.includes('EXECUTIVE')) return 'Ban Giám đốc'
  if (roles.includes('KSVH_MANAGER') || roles.includes('KSVH_LEAD')) return 'Quản lý KSVH'
  if (roles.includes('QC_INSPECTOR')) return 'Chuyên viên QC'
  if (roles.includes('STORE_MANAGER')) return 'Cửa hàng trưởng'
  return roleLabel(roles[0]!)
}

export const SidebarProfile = React.memo(function SidebarProfile({
  user,
  onLogout,
  loggingOut,
  collapsed,
  onOpenQc,
}: SidebarProfileProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [themeOpen, setThemeOpen] = useState(false)
  const [passwordOpen, setPasswordOpen] = useState(false)
  const navigate = useNavigate()
  /** Đóng menu rồi thực hiện hành động. */
  const pick = (action: () => void) => {
    setDropdownOpen(false)
    action()
  }

  const avatar = (
    <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Avatar
        size={collapsed ? 34 : 36}
        style={{
          background: 'rgba(255, 255, 255, 0.22)',
          color: '#ffffff',
          fontWeight: 700,
          fontSize: 14,
          flexShrink: 0,
          border: '1px solid rgba(255, 255, 255, 0.35)',
        }}
      >
        {initialsOf(user?.fullName)}
      </Avatar>
    </div>
  )

  return (
    <div
      style={{
        padding: collapsed ? '10px 8px 12px' : '10px 10px 12px',
        marginTop: 'auto',
        background: 'transparent',
      }}
    >
      <Dropdown
        open={dropdownOpen}
        onOpenChange={setDropdownOpen}
        trigger={['click']}
        placement="topLeft"
        rootClassName="sidebar-profile-dropdown"
        popupRender={() => (
          <div className="sidebar-profile-flyout">
            <div className="sidebar-profile-flyout__header">
              <Avatar size={40} className="sidebar-profile-flyout__avatar">
                {initialsOf(user?.fullName)}
              </Avatar>
              <div className="sidebar-profile-flyout__info">
                <div className="sidebar-profile-flyout__name" title={cleanDisplayName(user?.fullName)}>
                  {cleanDisplayName(user?.fullName)}
                </div>
                <div className="sidebar-profile-flyout__role-badge">
                  <span>{getPrimaryRoleLabel(user?.roles)}</span>
                </div>
              </div>
            </div>

            <div className="sidebar-profile-flyout__menu">
              <FlyoutItem
                tone="profile"
                icon={<IdcardOutlined />}
                title="Hồ sơ cá nhân"
                desc="Email, số điện thoại, thiết bị đăng nhập"
                onClick={() => pick(() => void navigate(ROUTES.admin.profile))}
              />
              <FlyoutItem
                tone="theme"
                icon={<BgColorsOutlined />}
                title="Đổi chủ đề / Hình nền"
                desc="Tùy biến không gian làm việc"
                onClick={() => pick(() => setThemeOpen(true))}
              />
              <FlyoutItem
                tone="password"
                icon={<KeyOutlined />}
                title="Đổi mật khẩu"
                desc="Bảo vệ tài khoản của bạn"
                onClick={() => pick(() => setPasswordOpen(true))}
              />
              {onOpenQc && (
                <FlyoutItem
                  tone="switch"
                  icon={<MobileOutlined />}
                  title="Giao diện chấm"
                  desc="Chấm phiếu, xác nhận và nghiệm thu lỗi"
                  onClick={() => pick(onOpenQc)}
                />
              )}
              <FlyoutItem
                tone="logout"
                danger
                disabled={loggingOut}
                icon={<LogoutOutlined />}
                title={loggingOut ? 'Đang đăng xuất…' : 'Đăng xuất tài khoản'}
                desc="Kết thúc phiên làm việc"
                onClick={() => pick(onLogout)}
              />
            </div>
          </div>
        )}
      >
        {collapsed ? (
          <Tooltip title={cleanDisplayName(user?.fullName)} placement="right">
            <Flex justify="center" style={{ cursor: 'pointer' }}>
              {avatar}
            </Flex>
          </Tooltip>
        ) : (
          <button
            type="button"
            className="sidebar-account-card"
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '10px 12px',
              borderRadius: 16,
              border: '1px solid rgba(255, 255, 255, 0.18)',
              background: 'rgba(255, 255, 255, 0.1)',
              backdropFilter: 'blur(14px)',
              WebkitBackdropFilter: 'blur(14px)',
              cursor: 'pointer',
              textAlign: 'left',
              transition: 'all 0.2s ease',
            }}
          >
            {avatar}
            <Flex vertical style={{ flex: 1, minWidth: 0, lineHeight: 1.25, gap: 2 }}>
              {/* Họ tên hiện đủ: dài thì xuống dòng, không cắt "…" */}
              <span
                style={{
                  fontSize: 14,
                  fontWeight: 650,
                  color: '#ffffff',
                  lineHeight: 1.3,
                  overflowWrap: 'anywhere',
                  textShadow: '0 1px 2px rgba(0, 0, 0, 0.35)',
                }}
              >
                {cleanDisplayName(user?.fullName)}
              </span>
              <span
                style={{
                  fontSize: 12.5,
                  color: 'rgba(255, 255, 255, 0.78)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {getPrimaryRoleLabel(user?.roles)}
              </span>
            </Flex>
            <UpOutlined style={{ fontSize: 10, color: 'rgba(255, 255, 255, 0.65)', flexShrink: 0 }} />
          </button>
        )}
      </Dropdown>
      {themeOpen && (
        <Suspense fallback={null}>
          <ThemeModal open={themeOpen} onClose={() => setThemeOpen(false)} />
        </Suspense>
      )}
      {passwordOpen && (
        <Suspense fallback={null}>
          <ChangePasswordModal open={passwordOpen} onClose={() => setPasswordOpen(false)} />
        </Suspense>
      )}
    </div>
  )
})
