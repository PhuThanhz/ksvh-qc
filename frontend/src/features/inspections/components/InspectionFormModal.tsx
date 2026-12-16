import { Segmented } from 'antd'
import { useState } from 'react'
import { SheetModal } from '@/components/feedback/SheetModal'
import { InspectionBatchForm } from '@/features/inspections/components/InspectionBatchForm'
import { InspectionSingleForm } from '@/features/inspections/components/InspectionSingleForm'
import type { InspectionCreateRequest } from '@/features/inspections/inspection.types'
import { PERMISSIONS, usePermission } from '@/permissions'

interface Props {
  open: boolean
  onClose: () => void
  initialValues?: Partial<InspectionCreateRequest>
  /** Cho phép chuyển sang tạo hàng loạt (mặc định bật ở /admin nếu có quyền lập kế hoạch). */
  allowBatch?: boolean
}

export function InspectionFormModal({ open, onClose, initialValues, allowBatch = true }: Props) {
  const [mode, setMode] = useState<'SINGLE' | 'BATCH'>('SINGLE')
  const { can } = usePermission()
  const showBatchToggle = allowBatch && !initialValues && can(PERMISSIONS.PLAN.CREATE)
  const activeMode = showBatchToggle ? mode : 'SINGLE'

  return (
    <SheetModal open={open} title="Tạo phiếu kiểm tra" onCancel={onClose} footer={null} width={760}>
      {showBatchToggle && (
        <div className="sheet-switcher">
          <Segmented
            value={activeMode}
            onChange={(val) => setMode(val as 'SINGLE' | 'BATCH')}
            options={[
              { value: 'SINGLE', label: 'Một nhà hàng' },
              { value: 'BATCH', label: 'Nhiều nhà hàng' },
            ]}
          />
        </div>
      )}

      {activeMode === 'SINGLE' ? (
        <InspectionSingleForm onSuccess={onClose} onCancel={onClose} initialValues={initialValues} />
      ) : (
        <InspectionBatchForm onSuccess={onClose} onCancel={onClose} />
      )}
    </SheetModal>
  )
}
