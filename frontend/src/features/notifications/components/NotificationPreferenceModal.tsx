import { MailOutlined } from '@ant-design/icons'
import { App, Card, Form, Input, Modal, Switch, Typography } from 'antd'
import { useEffect } from 'react'
import { PushDeviceCard } from '@/features/notifications/components/PushDeviceCard'
import {
  useNotificationPreferences,
  useUpdateNotificationPreferences,
} from '@/features/notifications/hooks/useNotifications'

const { Text } = Typography

interface EmailFormValues {
  emailEnabled: boolean
  customEmail: string
}

export interface NotificationPreferenceModalProps {
  open: boolean
  onClose: () => void
}

export function NotificationPreferenceModal({ open, onClose }: NotificationPreferenceModalProps) {
  const { message } = App.useApp()
  const { data: pref, isLoading } = useNotificationPreferences()
  const updateMutation = useUpdateNotificationPreferences()
  const [form] = Form.useForm<EmailFormValues>()

  useEffect(() => {
    if (open && pref) {
      form.setFieldsValue({ emailEnabled: pref.emailEnabled, customEmail: pref.customEmail ?? '' })
    }
  }, [open, pref, form])

  const handleFinish = async (values: EmailFormValues) => {
    try {
      await updateMutation.mutateAsync({
        emailEnabled: values.emailEnabled,
        pushEnabled: pref?.pushEnabled ?? true,
        // Backend nhận null = dùng email mặc định (kiểu sinh từ OpenAPI chưa ghi nullable).
        customEmail: (values.customEmail?.trim() || null) as string,
      })
      message.success('Đã lưu cấu hình thông báo')
      onClose()
    } catch {
      message.error('Không thể lưu cấu hình, vui lòng thử lại')
    }
  }

  return (
    <Modal
      title="Cài đặt kênh nhận thông báo"
      open={open}
      onCancel={onClose}
      onOk={() => form.submit()}
      confirmLoading={updateMutation.isPending}
      okText="Lưu thay đổi"
      cancelText="Đóng"
      destroyOnHidden
      width={460}
    >
      <PushDeviceCard />

      <Form form={form} layout="vertical" onFinish={handleFinish} disabled={isLoading} style={{ marginTop: 16 }}>
        <Card size="small" style={{ background: '#fafafa' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span>
              <MailOutlined style={{ marginRight: 8, color: '#1677ff' }} />
              <Text strong>Thông báo qua Email</Text>
            </span>
            <Form.Item name="emailEnabled" valuePropName="checked" noStyle>
              <Switch checkedChildren="Bật" unCheckedChildren="Tắt" aria-label="Bật thông báo qua email" />
            </Form.Item>
          </div>
          <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 12 }}>
            Nhận thông báo sự cố M4, kế hoạch kiểm tra, kết quả thẩm định &amp; nghiệm thu.
          </Text>
          <Form.Item
            name="customEmail"
            label="Email nhận thông báo (để trống nếu dùng mặc định)"
            rules={[{ type: 'email', message: 'Email không đúng định dạng' }]}
            style={{ marginBottom: 0 }}
          >
            <Input placeholder={pref?.resolvedEmail ? `Mặc định: ${pref.resolvedEmail}` : 'Chưa có email – nhập địa chỉ'} />
          </Form.Item>
        </Card>
      </Form>
    </Modal>
  )
}
