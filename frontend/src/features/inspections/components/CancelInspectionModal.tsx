import { Form, Input } from 'antd'
import { FormSection } from '@/components/data-entry/FormSection'
import { SheetModal } from '@/components/feedback/SheetModal'
import { SheetForm } from '@/components/data-entry/SheetForm'

export interface CancelInspectionModalProps {
  open: boolean
  reason: string
  loading: boolean
  onChangeReason: (val: string) => void
  onConfirm: () => void
  onCancel: () => void
}

export function CancelInspectionModal({
  open,
  reason,
  loading,
  onChangeReason,
  onConfirm,
  onCancel,
}: CancelInspectionModalProps) {
  return (
    <SheetModal
      title="Huỷ phiếu kiểm tra"
      width={480}
      open={open}
      okText="Huỷ phiếu"
      cancelText="Đóng"
      okButtonProps={{ danger: true, loading }}
      onCancel={onCancel}
      onOk={onConfirm}
    >
      <SheetForm stacked>
        <FormSection hint="Toàn bộ dữ liệu của phiếu sẽ bị huỷ.">
          <Form.Item label="Lý do huỷ" required>
            <Input.TextArea rows={3} placeholder="Nhập lý do" value={reason} onChange={(e) => onChangeReason(e.target.value)} />
          </Form.Item>
        </FormSection>
      </SheetForm>
    </SheetModal>
  )
}
