import { BellOutlined, EditOutlined, KeyOutlined } from '@ant-design/icons'
import { Alert, Button, Card, Col, Descriptions, Empty, Row, Skeleton, Space, Tag } from 'antd'
import { useState } from 'react'
import { PageContainer } from '@/components/layout/PageContainer'
import { ChangePasswordModal } from '@/features/auth'
import { NotificationPreferenceModal } from '@/features/notifications'
import { EmailChangeModal } from '@/features/profile/components/EmailChangeModal'
import { PhoneEditModal } from '@/features/profile/components/PhoneEditModal'
import { SessionList } from '@/features/profile/components/SessionList'
import { useProfile } from '@/features/profile/hooks/useProfile'
import { useConfirm } from '@/hooks/useConfirm'
import { useNotify } from '@/hooks/useNotify'
import { getErrorMessage } from '@/lib/http'
import { roleLabel } from '@/permissions'

type Dialog = 'email' | 'phone' | 'password' | 'notifications' | null

const dash = (v?: string | null) => v || '—'

/** Hồ sơ cá nhân (/admin/profile): thông tin tài khoản, hồ sơ nhân viên, bảo mật, thiết bị đang đăng nhập. */
export function ProfilePage() {
  const { data: profile, isLoading, isError, error } = useProfile()
  const [dialog, setDialog] = useState<Dialog>(null)
  const confirm = useConfirm()
  const notify = useNotify()
  const close = () => setDialog(null)
  const employee = profile?.employee

  return (
    <PageContainer title="Hồ sơ cá nhân" subtitle="Thông tin tài khoản, liên hệ và các thiết bị đang đăng nhập">
      {isError && <Alert type="error" showIcon title={getErrorMessage(error)} style={{ marginBottom: 16 }} />}
      <Row gutter={[16, 16]}>
        <Col xs={24} xl={12}>
          <Card title="Tài khoản" style={{ height: '100%' }}>
            {isLoading || !profile ? (
              <Skeleton active />
            ) : (
              <Descriptions column={1} size="small" colon={false} labelStyle={{ width: 150 }}>
                <Descriptions.Item label="Họ và tên">{profile.fullName}</Descriptions.Item>
                <Descriptions.Item label="Tên đăng nhập">{profile.username}</Descriptions.Item>
                <Descriptions.Item label="Vai trò">
                  <Space size={[4, 4]} wrap>
                    {profile.roles.map((r) => (
                      <Tag key={r} color="blue">
                        {roleLabel(r)}
                      </Tag>
                    ))}
                  </Space>
                </Descriptions.Item>
                <Descriptions.Item label="Email">
                  <Space wrap>
                    <span>{dash(profile.email)}</span>
                    <Button size="small" icon={<EditOutlined />} onClick={() => setDialog('email')}>
                      {profile.email ? 'Đổi email' : 'Thêm email'}
                    </Button>
                  </Space>
                </Descriptions.Item>
                <Descriptions.Item label="Email khôi phục">
                  {profile.resetEmail ?? <Tag color="orange">Chưa có email – hãy thêm để tự lấy lại mật khẩu</Tag>}
                </Descriptions.Item>
              </Descriptions>
            )}
            <Space wrap style={{ marginTop: 16 }}>
              <Button icon={<KeyOutlined />} onClick={() => setDialog('password')}>
                Đổi mật khẩu
              </Button>
              <Button icon={<BellOutlined />} onClick={() => setDialog('notifications')}>
                Cài đặt thông báo
              </Button>
            </Space>
          </Card>
        </Col>

        <Col xs={24} xl={12}>
          <Card title="Hồ sơ nhân viên" style={{ height: '100%' }}>
            {isLoading ? (
              <Skeleton active />
            ) : !employee ? (
              <Empty description="Tài khoản chưa liên kết hồ sơ nhân viên. Liên hệ Quản trị nghiệp vụ để liên kết." />
            ) : (
              <Descriptions column={1} size="small" colon={false} labelStyle={{ width: 150 }}>
                <Descriptions.Item label="Mã nhân viên">{employee.employeeCode}</Descriptions.Item>
                <Descriptions.Item label="Chức danh">{dash(employee.jobTitle)}</Descriptions.Item>
                <Descriptions.Item label="Nhà hàng / phòng ban">{dash(employee.orgUnitName)}</Descriptions.Item>
                <Descriptions.Item label="Số điện thoại">
                  <Space wrap>
                    <span>{dash(employee.phone)}</span>
                    <Button size="small" icon={<EditOutlined />} onClick={() => setDialog('phone')}>
                      Sửa
                    </Button>
                  </Space>
                </Descriptions.Item>
                <Descriptions.Item label="Email nhân sự">{dash(employee.email)}</Descriptions.Item>
              </Descriptions>
            )}
          </Card>
        </Col>

        <Col xs={24}>
          <Card title="Thiết bị đang đăng nhập">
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
