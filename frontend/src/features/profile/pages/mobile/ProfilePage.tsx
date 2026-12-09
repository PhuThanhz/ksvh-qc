import { List, NavBar, Skeleton } from 'antd-mobile'
import { useState } from 'react'
import { confirmMobile, mobileToast } from '@/components/feedback/mobileFeedback'
import { ChangePasswordModal } from '@/features/auth'
import { NotificationPreferenceModal } from '@/features/notifications'
import { EmailChangeModal } from '@/features/profile/components/EmailChangeModal'
import { PhoneEditModal } from '@/features/profile/components/PhoneEditModal'
import { SessionList } from '@/features/profile/components/SessionList'
import { useProfile } from '@/features/profile/hooks/useProfile'
import { getErrorMessage } from '@/lib/http'
import { roleLabel } from '@/permissions'

type Dialog = 'email' | 'phone' | 'password' | 'notifications' | null

const muted = { color: 'var(--adm-color-weak)' }

/** Hồ sơ cá nhân trên /qc (điện thoại, iPad): danh sách kiểu iOS, bấm vào dòng để sửa. */
export function ProfilePage() {
  const { data: profile, isLoading, isError, error } = useProfile()
  const [dialog, setDialog] = useState<Dialog>(null)
  const close = () => setDialog(null)
  const employee = profile?.employee

  return (
    <div className="qc-profile">
      <div className="qc-profile__nav">
        {/* Nút quay lại đã có ở thanh đầu của khung /qc → NavBar chỉ hiện tiêu đề. */}
        <NavBar back={null} backIcon={false} style={{ fontWeight: 600 }}>
          Hồ sơ cá nhân
        </NavBar>
      </div>

      <div className="qc-profile__body">
        {isError && <div className="qc-profile__error">{getErrorMessage(error)}</div>}
        {isLoading || !profile ? (
          <Skeleton.Paragraph lineCount={8} animated />
        ) : (
          <>
            <List header="Tài khoản" mode="card">
              <List.Item extra={profile.fullName}>Họ và tên</List.Item>
              <List.Item extra={profile.username}>Tên đăng nhập</List.Item>
              <List.Item extra={profile.roles.map(roleLabel).join(', ')}>Vai trò</List.Item>
              <List.Item
                description={
                  <>
                    <div className="qc-profile__value">{profile.email ?? <span style={muted}>Chưa có email</span>}</div>
                    {profile.resetEmail
                      ? `Mã quên mật khẩu gửi tới ${profile.resetEmail}`
                      : 'Thêm email để tự lấy lại mật khẩu khi quên'}
                  </>
                }
                onClick={() => setDialog('email')}
              >
                Email
              </List.Item>
            </List>

            <List header="Hồ sơ nhân viên" mode="card">
              {!employee ? (
                <List.Item description="Liên hệ Quản trị nghiệp vụ để liên kết">Chưa liên kết hồ sơ nhân viên</List.Item>
              ) : (
                <>
                  <List.Item extra={employee.employeeCode}>Mã nhân viên</List.Item>
                  <List.Item extra={employee.jobTitle ?? '—'}>Chức danh</List.Item>
                  <List.Item extra={employee.orgUnitName ?? '—'}>Đơn vị</List.Item>
                  <List.Item
                    extra={employee.phone ?? <span style={muted}>Chưa có</span>}
                    onClick={() => setDialog('phone')}
                  >
                    Số điện thoại
                  </List.Item>
                </>
              )}
            </List>

            <List header="Bảo mật & thông báo" mode="card">
              <List.Item onClick={() => setDialog('password')}>Đổi mật khẩu</List.Item>
              <List.Item onClick={() => setDialog('notifications')}>Cài đặt thông báo</List.Item>
            </List>

            <List header="Thiết bị đang đăng nhập" mode="card">
              <div className="qc-profile__sessions">
                <SessionList
                  confirm={(title, content) => confirmMobile({ title, content, confirmText: 'Đăng xuất' })}
                  notify={{ success: (m) => mobileToast.success(m), error: (m) => mobileToast.fail(m) }}
                />
              </div>
            </List>
          </>
        )}
      </div>

      <EmailChangeModal open={dialog === 'email'} onClose={close} currentEmail={profile?.email} />
      <PhoneEditModal open={dialog === 'phone'} onClose={close} currentPhone={employee?.phone} />
      {dialog === 'password' && <ChangePasswordModal open onClose={close} />}
      {dialog === 'notifications' && <NotificationPreferenceModal open onClose={close} />}
    </div>
  )
}
