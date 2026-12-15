import { SheetModal } from '@/components/feedback/SheetModal'
import { RiskLevelEditor } from '@/features/criteria/components/RiskLevelEditor'
import type { RiskLevel } from '@/features/criteria/criteria.types'
import { formatDate } from '@/utils/format-date'

export interface RiskLevelFormModalProps {
  open: boolean
  source: readonly RiskLevel[]
  effectiveFrom?: string
  onClose: () => void
  onSaved: (effectiveFrom: string) => void
}

/** Modal soạn thảo / tạo phiên bản bảng phân loại rủi ro. */
export function RiskLevelFormModal({
  open,
  source,
  effectiveFrom,
  onClose,
  onSaved,
}: RiskLevelFormModalProps) {
  return (
    <SheetModal
      open={open}
      title={effectiveFrom ? `Sửa bảng phân loại từ ${formatDate(effectiveFrom)}` : 'Cập nhật bảng phân loại rủi ro'}
      width={1100}
      footer={null}
      onCancel={onClose}
    >
      <RiskLevelEditor
        source={source}
        effectiveFrom={effectiveFrom}
        isModal
        onCancel={onClose}
        onSaved={(d) => {
          onSaved(d)
          onClose()
        }}
      />
    </SheetModal>
  )
}
