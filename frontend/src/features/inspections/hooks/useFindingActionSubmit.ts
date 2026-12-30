import type { FormInstance } from 'antd'
import { useFindingMutations } from './useInspectionData'
import type { FindingResponse } from '../inspection.types'
import { useNotify } from '@/hooks/useNotify'

export type FindingActionType =
  | 'CONFIRM'
  | 'APPEAL'
  | 'SUBMIT_REVIEW'
  | 'CONCLUDE_APPEAL'
  | 'SUBMIT_REMEDIATION'
  | 'VERIFY'

export const FINDING_ACTION_TITLES: Record<FindingActionType, string> = {
  CONFIRM: 'Xác nhận lỗi',
  APPEAL: 'Khiếu nại lỗi',
  SUBMIT_REVIEW: 'Thẩm định khiếu nại',
  CONCLUDE_APPEAL: 'Kết luận khiếu nại',
  SUBMIT_REMEDIATION: 'Đã khắc phục',
  VERIFY: 'Nghiệm thu khắc phục',
}

export function useFindingActionSubmit(
  finding: FindingResponse | undefined,
  action: FindingActionType | undefined,
  form: FormInstance,
  onClose: () => void,
) {
  const { confirm, appeal, submitReview, concludeAppeal, submitRemediation, verify } =
    useFindingMutations()
  const notify = useNotify()

  const isPending =
    confirm.isPending ||
    appeal.isPending ||
    submitReview.isPending ||
    concludeAppeal.isPending ||
    submitRemediation.isPending ||
    verify.isPending

  const onSubmit = async () => {
    if (!finding || !action) return
    const vals = await form.validateFields().catch((err: { errorFields?: { name: (string | number)[] }[] }) => {
      // Lỗi hiện ngay tại ô còn thiếu; cuộn tới ô đầu tiên vì khung dài hơn màn hình điện thoại.
      const first = err.errorFields?.[0]?.name
      if (first) form.scrollToField(first, { behavior: 'smooth', block: 'center' })
      return null
    })
    if (!vals) return
    try {
      if (action === 'CONFIRM') {
        await confirm.mutateAsync(finding.id)
        notify.success('Đã xác nhận điểm không phù hợp')
      } else if (action === 'APPEAL') {
        await appeal.mutateAsync({
          id: finding.id,
          body: {
            appealReason: vals.appealReason,
            appealEvidenceUrls: vals.appealEvidenceUrls,
          },
        })
        notify.success('Đã gửi khiếu nại')
      } else if (action === 'SUBMIT_REVIEW') {
        await submitReview.mutateAsync({
          id: finding.id,
          body: { verdict: vals.verdict, comment: vals.comment },
        })
        notify.success('Đã gửi ý kiến thẩm định khiếu nại')
      } else if (action === 'CONCLUDE_APPEAL') {
        await concludeAppeal.mutateAsync({
          id: finding.id,
          body: { conclusion: vals.conclusion, meetingNotes: vals.meetingNotes },
        })
        notify.success('Đã kết luận họp thẩm định khiếu nại')
      } else if (action === 'SUBMIT_REMEDIATION') {
        await submitRemediation.mutateAsync({
          id: finding.id,
          body: {
            remediationEvidenceUrls: vals.remediationEvidenceUrls,
            remediationNote: vals.remediationNote?.trim() || undefined,
            rootCause: vals.rootCause?.trim() || undefined,
            preventiveAction: vals.preventiveAction?.trim() || undefined,
          },
        })
        notify.success('Đã đánh dấu khắc phục, chờ nghiệm thu')
      } else if (action === 'VERIFY') {
        await verify.mutateAsync({ id: finding.id, body: { passed: vals.passed, comment: vals.comment } })
        notify.success('Đã nghiệm thu kết quả khắc phục')
      }
      onClose()
    } catch (err: unknown) {
      notify.error((err as { message?: string })?.message ?? 'Đã xảy ra lỗi')
    }
  }

  return { onSubmit, isPending }
}
