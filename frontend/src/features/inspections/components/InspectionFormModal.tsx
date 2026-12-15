import { Segmented } from 'antd'
import { useState } from 'react'
import { SheetModal } from '@/components/feedback/SheetModal'
import { InspectionBatchForm } from '@/features/inspections/components/InspectionBatchForm'
import { InspectionSingleForm } from '@/features/inspections/components/InspectionSingleForm'
import type { InspectionCreateRequest } from '@/features/inspections/inspection.types'

interface Props {
  open: boolean
  onClose: () => void
  initialValues?: Partial<InspectionCreateRequest>
}

export function InspectionFormModal({ open, onClose, initialValues }: Props) {
  const [mode, setMode] = useState<'SINGLE' | 'BATCH'>('SINGLE')

  return (
    <SheetModal open={open} title="Tạo phiếu kiểm tra" onCancel={onClose} footer={null} width={760}>
      {!initialValues && (
        <div className="sheet-switcher">
          <Segmented
            value={mode}
            onChange={(val) => setMode(val as 'SINGLE' | 'BATCH')}
            options={[
              { value: 'SINGLE', label: 'Một nhà hàng' },
              { value: 'BATCH', label: 'Nhiều nhà hàng' },
            ]}
          />
        </div>
      )}

      {mode === 'SINGLE' || initialValues ? (
        <InspectionSingleForm onSuccess={onClose} onCancel={onClose} initialValues={initialValues} />
      ) : (
        <InspectionBatchForm onSuccess={onClose} onCancel={onClose} />
      )}
    </SheetModal>
  )
}
