import { Alert, Card, Col, Empty, Row, Skeleton, Tag } from 'antd'
import { useState, type ReactNode } from 'react'
import { PageContainer } from '@/components/layout/PageContainer'
import { ChangePasswordModal } from '@/features/auth'
import { NotificationPreferenceModal } from '@/features/notifications'
import { AvatarEditor } from '@/features/profile/components/AvatarEditor'
import { EmailChangeModal } from '@/features/profile/components/EmailChangeModal'
import { PhoneEditModal } from '@/features/profile/components/PhoneEditModal'
import { SessionList } from '@/features/profile/components/SessionList'
import { useProfile } from '@/features/profile/hooks/useProfile'
import { useConfirm } from '@/hooks/useConfirm'
import { useNotify } from '@/hooks/useNotify'
import { getErrorMessage } from '@/lib/http'

type Dialog = 'email' | 'phone' | 'password' | 'notifications' | null

const dash = (v?: string | null) => v || <span className="profile-rows__empty">Chưa có</span>

/** Một dòng thông tin: nhãn trái, giá trị phải, nút sửa (nếu có) ở mép phải. */
function InfoRow({ label, children, action, onAction }: { label: string; children?: ReactNode; action?: string; onAction?: () => void }) {
  return (
    <div className="profile-rows__row">
      <span className="profile-rows__label">{label}</span>
      <span className="profile-rows__value">{children}</span>
      {action && (
        <button type="button" className="profile-rows__action" aria-label={`${action} ${label.toLowerCase()}`} onClick={onAction}>
          {action}
        </button>
      )}
    </div>
  )
}

/** Hồ sơ cá nhân (/admin/profile): thông tin tài khoản, hồ sơ nhân viên, bảo mật, thiết bị đang đăng nhập. */
export function ProfilePage() {
  const { data: profile, isLoading, isError, error } = useProfile()
  const [dialog, setDialog] = useState<Dialog>(null)
  const confirm = useConfirm()
  const notify = useNotify()
  const close = () => setDialog(null)
  const employee = profile?.employee

  return (
    <PageContainer title="Hồ sơ cá nhân">
      {isError && <Alert type="error" showIcon title={getErrorMessage(error)} style={{ marginBottom: 16 }} />}
      <Row gutter={[16, 16]}>
        <Col xs={24}>
          <Card className="profile-hero">
            {isLoading || !profile ? (
              <Skeleton active avatar={{ size: 84 }} paragraph={{ rows: 1 }} />
            ) : (
              <AvatarEditor profile={profile} notify={{ success: notify.success, error: notify.error }} />
            )}
          </Card>
        </Col>

        <Col xs={24} xl={12}>
          <Card title="Tài khoản" className="profile-card">
            {isLoading || !profile ? (
              <Skeleton active />
            ) : (
              <div className="profile-rows">
                <InfoRow label="Tên đăng nhập">{profile.username}</InfoRow>
                <InfoRow label="Email" action={profile.email ? 'Đổi' : 'Thêm'} onAction={() => setDialog('email')}>
                  {dash(profile.email)}
                </InfoRow>
                <InfoRow label="Email khôi phục">
                  {profile.resetEmail ?? <Tag color="orange">Chưa có, hãy thêm email</Tag>}
                </InfoRow>
                <InfoRow label="Mật khẩu" action="Đổi" onAction={() => setDialog('password')}>••••••••</InfoRow>
                <InfoRow label="Thông báo" action="Cài đặt" onAction={() => setDialog('notifications')} />
              </div>
            )}
          </Card>
        </Col>

        <Col xs={24} xl={12}>
          <Card title="Hồ sơ nhân viên" className="profile-card">
            {isLoading ? (
              <Skeleton active />
            ) : !employee ? (
              <Empty description="Tài khoản chưa liên kết hồ sơ nhân viên. Liên hệ Quản trị nghiệp vụ để liên kết." />
            ) : (
              <div className="profile-rows">
                <InfoRow label="Mã nhân viên">{employee.employeeCode}</InfoRow>
                <InfoRow label="Chức danh">{dash(employee.jobTitle)}</InfoRow>
                <InfoRow label="Đơn vị">{dash(employee.orgUnitName)}</InfoRow>
                <InfoRow label="Số điện thoại" action={employee.phone ? 'Sửa' : 'Thêm'} onAction={() => setDialog('phone')}>
                  {dash(employee.phone)}
                </InfoRow>
                <InfoRow label="Email nhân sự">{dash(employee.email)}</InfoRow>
              </div>
            )}
          </Card>
        </Col>

        <Col xs={24}>
          <Card title="Thiết bị đang đăng nhập" className="profile-card">
            <SessionList
              confirm={(title, content) => confirm({ title, content, okText: 'Đăng xuất', danger: true })}
              notify={{ success: notify.success, error: notify.error }}
            />
          </Card>
        </Col>
      </Row>

      <EmailChangeModal open={dialog === 'email'} onClose={close} currentEmail={profile?.email} />
      <PhoneEditModal open={dialog === 'phone'} onClose={close} currentPhone={employee?.phone} />
      {dialog === 'password' && <ChangePasswordModal open onClose={close} />}
      {dialog === 'notifications' && <NotificationPreferenceModal open onClose={close} />}
    </PageContainer>
  )
}
