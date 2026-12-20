import { confirmMobile, mobileToast } from '@/components/feedback/mobileFeedback'
import { useInspectionMutations } from '@/features/inspections/hooks/useInspectionData'
import type { InspectionResponse } from '@/features/inspections/inspection.types'
import { getErrorMessage } from '@/lib/http'

/** Cửa hàng trưởng xác nhận đã xem biên bản: hỏi lại, gửi, báo kết quả. */
export function useAcknowledgeInspection() {
  const { acknowledge } = useInspectionMutations()
  const confirmRead = async (inspection: InspectionResponse) => {
    const ok = await confirmMobile({
      title: 'Xác nhận đã xem biên bản?',
      content: `${inspection.code} · ${inspection.restaurantName ?? ''}. Sau khi xác nhận, phiếu hoàn thành.`,
    })
    if (!ok) return
    try {
      await acknowledge.mutateAsync(inspection.id)
      mobileToast.success('Đã xác nhận, phiếu hoàn thành')
    } catch (err) {
      mobileToast.fail(getErrorMessage(err))
    }
  }
  return { confirmRead, isPending: acknowledge.isPending }
}
