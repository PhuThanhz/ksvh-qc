import { Form, Select } from 'antd'
import { useState } from 'react'
import { SheetForm } from '@/components/data-entry/SheetForm'
import { FormSection } from '@/components/data-entry/FormSection'
import { SheetModal } from '@/components/feedback/SheetModal'
import { plansApi } from '@/features/inspections/api/inspection.api'
import { usePlans } from '@/features/inspections/hooks/useInspectionData'
import type { PlanAssignmentRequest } from '@/features/inspections/inspection.types'
import { useNotify } from '@/hooks/useNotify'

interface Props {
  open: boolean
  currentPlanId?: number
  onClose: () => void
  onCopy: (assignments: PlanAssignmentRequest[]) => void
}

export function PlanCopyModal({ open, currentPlanId, onClose, onCopy }: Props) {
  const [selectedPlanId, setSelectedPlanId] = useState<number | undefined>()
  const [loading, setLoading] = useState(false)
  const notify = useNotify()
  const { data: plansData, isLoading: loadingPlans } = usePlans({ size: 50 })

  const availablePlans = (plansData?.items ?? []).filter((p) => p.id !== currentPlanId)

  const handleCopy = async () => {
    if (!selectedPlanId) return
    setLoading(true)
    try {
      const items = await plansApi.copyableAssignments(selectedPlanId)
      if (!items || items.length === 0) {
        notify.warning('Kế hoạch được chọn không có phân công nào để sao chép')
        return
      }
      const mapped: PlanAssignmentRequest[] = items.map((a) => ({
        restaurantId: a.restaurantId,
        inspectorId: a.inspectorId,
        templateId: a.templateId,
        topicGroupIds: a.topicGroupIds,
        criterionIds: a.criterionIds,
      }))
      onCopy(mapped)
      notify.success(`Đã sao chép ${mapped.length} phân công từ kế hoạch đã chọn`)
      onClose()
    } catch (err: unknown) {
      notify.error((err as { message?: string })?.message ?? 'Không thể sao chép phân công')
    } finally {
      setLoading(false)
    }
  }

  return (
    <SheetModal
      open={open}
      title="Sao chép phân công"
      okText="Sao chép"
      okButtonProps={{ disabled: !selectedPlanId }}
      confirmLoading={loading}
      onOk={handleCopy}
      onCancel={onClose}
    >
      <SheetForm>
        <FormSection hint="Lấy nhà hàng, chuyên viên và mẫu phiếu từ kế hoạch đã chọn. Ngày kiểm tra đặt theo ngày đầu của kế hoạch hiện tại.">
          <Form.Item label="Kế hoạch nguồn" required>
            <Select
              placeholder="Chọn kế hoạch"
              loading={loadingPlans}
              value={selectedPlanId}
              onChange={setSelectedPlanId}
              options={availablePlans.map((p) => ({
                value: p.id,
                label: `${p.planCode} - ${p.title} (${p.assignments?.length || 0} nhà hàng)`,
              }))}
              showSearch={{ optionFilterProp: 'label' }}
            />
          </Form.Item>
        </FormSection>
      </SheetForm>
    </SheetModal>
  )
}
