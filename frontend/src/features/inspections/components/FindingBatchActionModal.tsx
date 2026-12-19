import { useQueryClient } from '@tanstack/react-query'
import { Form, Input, Radio } from 'antd'
import { useState } from 'react'
import { SheetForm } from '@/components/data-entry/SheetForm'
import { FormSection } from '@/components/data-entry/FormSection'
import { SheetModal } from '@/components/feedback/SheetModal'
import { findingsApi } from '@/features/inspections/api/inspection.api'
import type { FindingResponse } from '@/features/inspections/inspection.types'
import { useNotify } from '@/hooks/useNotify'

export type BatchActionType = 'CONFIRM' | 'VERIFY'

interface Props {
  open: boolean
  actionType?: BatchActionType
  findings: FindingResponse[]
  onClose: () => void
  onSuccess: () => void
}

export function FindingBatchActionModal({ open, actionType, findings, onClose, onSuccess }: Props) {
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const notify = useNotify()
  const qc = useQueryClient()

  if (!actionType) return null

  const title =
    actionType === 'CONFIRM'
      ? `Xác nhận nhận lỗi hàng loạt (${findings.length} lỗi)`
      : `Nghiệm thu đóng lỗi hàng loạt (${findings.length} lỗi)`

  const handleSubmit = async () => {
    const vals = await form.validateFields().catch(() => null)
    if (!vals) return // Lỗi đã hiện ngay tại ô còn thiếu
    try {
      setLoading(true)
      const ids = findings.map((f) => f.id)

      if (actionType === 'CONFIRM') {
        const res = await findingsApi.batchConfirm({
          findingIds: ids,
          agreed: true,
          note: vals.note,
        })
        handleResult(res.successCount, res.failedCount, res.errors, 'xác nhận')
      } else if (actionType === 'VERIFY') {
        const res = await findingsApi.batchVerify({
          findingIds: ids,
          approved: vals.approved,
          note: vals.note,
        })
        handleResult(res.successCount, res.failedCount, res.errors, 'nghiệm thu')
      }

      await qc.invalidateQueries({ queryKey: ['inspections'] })
      form.resetFields()
      onSuccess()
      onClose()
    } catch (err: unknown) {
      notify.error((err as { message?: string })?.message ?? 'Đã có lỗi xảy ra')
    } finally {
      setLoading(false)
    }
  }

  const handleResult = (success: number, failed: number, errors: string[], verb: string) => {
    if (failed === 0) {
      notify.success(`Đã ${verb} thành công ${success} lỗi vi phạm`)
    } else {
      notify.warning(`Đã ${verb} ${success}/${success + failed} lỗi. Lỗi: ${errors.join(', ')}`)
    }
  }

  return (
    <SheetModal open={open} title={title} okText="Xác nhận" confirmLoading={loading} onOk={handleSubmit} onCancel={onClose}>
      <SheetForm form={form} stacked>
        {actionType === 'CONFIRM' && (
          <FormSection hint={`Nhà hàng đồng ý với ${findings.length} lỗi đã chọn.`}>
            <Form.Item name="note" label="Ghi chú">
              <Input.TextArea autoSize={{ minRows: 2, maxRows: 8 }} placeholder="Không bắt buộc" />
            </Form.Item>
          </FormSection>
        )}

        {actionType === 'VERIFY' && (
          <FormSection hint={`Áp dụng chung cho ${findings.length} lỗi đã nộp bằng chứng.`}>
            <Form.Item name="approved" label="Kết quả nghiệm thu" initialValue={true} rules={[{ required: true }]}>
              <Radio.Group className="sheet-radio">
                <Radio value={true}>Đạt: đóng lỗi</Radio>
                <Radio value={false}>Chưa đạt: yêu cầu làm lại</Radio>
              </Radio.Group>
            </Form.Item>
            <Form.Item name="note" label="Nhận xét">
              <Input.TextArea autoSize={{ minRows: 2, maxRows: 8 }} placeholder="Đánh giá thực tế hoặc lý do chưa đạt" />
            </Form.Item>
          </FormSection>
        )}
      </SheetForm>
    </SheetModal>
  )
}
