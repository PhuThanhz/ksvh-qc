import { App, Form, Input, Switch } from 'antd'
import { useEffect } from 'react'
import { SheetForm } from '@/components/data-entry/SheetForm'
import { FormSection } from '@/components/data-entry/FormSection'
import { SheetModal } from '@/components/feedback/SheetModal'
import { PushDeviceCard } from '@/features/notifications/components/PushDeviceCard'
import { TelegramCard } from '@/features/notifications/components/TelegramCard'
import {
  useNotificationPreferences,
  useUpdateNotificationPreferences,
} from '@/features/notifications/hooks/useNotifications'
import { canUseTelegram } from '@/permissions'
import { useSession } from '@/features/auth'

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
  const { user } = useSession()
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
    <SheetModal
      title="Cài đặt thông báo"
      open={open}
      width={500}
      okText="Lưu"
      confirmLoading={updateMutation.isPending}
      onOk={() => form.submit()}
      onCancel={onClose}
    >
      <PushDeviceCard />
      {canUseTelegram(user) && <TelegramCard />}
      <SheetForm form={form} onFinish={handleFinish} disabled={isLoading}>
        <FormSection
          title="Email"
          hint={`Nhận sự cố M4, kế hoạch kiểm tra, kết quả thẩm định và nghiệm thu.${pref?.resolvedEmail ? ' Để trống địa chỉ nếu dùng email mặc định.' : ''}`}
        >
          <Form.Item name="emailEnabled" label="Gửi qua email" valuePropName="checked">
            <Switch aria-label="Bật thông báo qua email" />
          </Form.Item>
          <Form.Item name="customEmail" label="Địa chỉ nhận" className="sheet-stack" rules={[{ type: 'email', message: 'Email không đúng định dạng' }]}>
            <Input placeholder={pref?.resolvedEmail ? `Mặc định: ${pref.resolvedEmail}` : 'Chưa có email, nhập địa chỉ'} />
          </Form.Item>
        </FormSection>
      </SheetForm>
    </SheetModal>
  )
}
