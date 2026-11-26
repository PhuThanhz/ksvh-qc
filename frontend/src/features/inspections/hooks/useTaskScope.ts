import { useSearchParams } from 'react-router'
import { useMyTasks, useTeamTasks } from '@/features/inspections/hooks/useInspectionData'
import { PERMISSIONS, usePermission } from '@/permissions'

export type TaskScope = 'mine' | 'team'

/**
 * Chọn nguồn việc chấm cho /qc: "Của tôi" (/my-tasks) hoặc "Cả đội" (/team-tasks, cần quyền xem tất cả phiếu).
 * Lựa chọn lưu trên URL (?scope=) để tab Việc và tab Lịch dùng chung.
 * Mặc định: người không đi chấm hoặc chưa được giao phiếu nào → xem cả đội.
 */
export function useTaskScope() {
  const { allows } = usePermission()
  const canPerform = allows(PERMISSIONS.INSPECTION.PERFORM)
  const canSeeTeam = allows(PERMISSIONS.INSPECTION.READ_ALL)
  const [searchParams, setSearchParams] = useSearchParams()

  const mine = useMyTasks(canPerform)
  const myTasksEmpty = !canPerform || (mine.isSuccess && mine.data.length === 0)

  const urlScope = searchParams.get('scope')
  const scope: TaskScope = !canSeeTeam
    ? 'mine'
    : urlScope === 'mine' || urlScope === 'team'
      ? urlScope
      : myTasksEmpty
        ? 'team'
        : 'mine'

  const team = useTeamTasks(canSeeTeam && scope === 'team')
  const active = scope === 'team' ? team : mine

  const setScope = (next: TaskScope) =>
    setSearchParams(
      (prev) => {
        prev.set('scope', next)
        return prev
      },
      { replace: true },
    )

  return {
    scope,
    setScope,
    /** Có cả hai lựa chọn → hiện nút chuyển. */
    canSwitch: canSeeTeam && canPerform,
    canSeeTeam,
    tasks: active.data,
    isLoading: active.isLoading || (scope === 'mine' && mine.isLoading),
    refetch: () => active.refetch(),
  }
}
