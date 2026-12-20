import { useState } from 'react'
import { FormSection } from '@/components/data-entry/FormSection'
import { SheetModal } from '@/components/feedback/SheetModal'
import { ReviewerPicker } from '@/features/inspections/components/ReviewerPicker'
import { MAX_REVIEWERS } from '@/features/inspections/constants/reviewer'
import { useCandidateReviewers, useFindingMutations } from '@/features/inspections/hooks/useInspectionData'
import type { FindingResponse } from '@/features/inspections/inspection.types'
import { useNotify } from '@/hooks/useNotify'
import { getErrorMessage } from '@/lib/http'

interface Props {
  open: boolean
  finding: FindingResponse
  onClose: () => void
}

/** Trưởng nhóm / Quản lý KSVH mời thêm một hoặc nhiều người vào hội đồng thẩm định. */
export function AddReviewersModal({ open, finding, onClose }: Props) {
  const [ids, setIds] = useState<number[]>([])
  const { data: candidates = [], isLoading } = useCandidateReviewers(open ? finding.id : undefined)
  const { addReviewers } = useFindingMutations()
  const notify = useNotify()
  const max = MAX_REVIEWERS - (finding.appealReviews?.length ?? 0)

  const close = () => {
    setIds([])
    onClose()
  }
  const submit = async () => {
    try {
      await addReviewers.mutateAsync({ id: finding.id, body: { reviewerIds: ids } })
      notify.success(`Đã mời ${ids.length} người thẩm định`)
      close()
    } catch (err) {
      notify.error(getErrorMessage(err))
    }
  }

  return (
    <SheetModal className="finding-action" width={520} open={open} title="Mời thêm người thẩm định"
      okText={ids.length > 0 ? `Mời ${ids.length} người` : 'Mời'} okButtonProps={{ disabled: ids.length === 0 }}
      confirmLoading={addReviewers.isPending} onOk={submit} onCancel={close}>
      <div className="sheet-form">
        <FormSection title="Chọn một hoặc nhiều người" extra={<span className="form-section__count">Còn mời được {max - ids.length}</span>}
          hint="Khiếu nại chỉ có kết luận khi mọi người đã cho ý kiến.">
          <ReviewerPicker candidates={candidates} loading={isLoading} max={max} value={ids} onChange={setIds} />
        </FormSection>
      </div>
    </SheetModal>
  )
}
