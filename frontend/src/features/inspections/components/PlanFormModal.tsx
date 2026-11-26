import { CalendarOutlined, SendOutlined } from '@ant-design/icons'
import { Button, Form, Spin } from 'antd'
import dayjs from 'dayjs'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { DetailDrawer } from '@/components/feedback/detail'
import { PlanAssignmentEditor } from '@/features/inspections/components/PlanAssignmentEditor'
import { PlanInfoFields } from '@/features/inspections/components/PlanInfoFields'
import { defaultPlanTitle, type PlanInfoValues, type PlanKind } from '@/features/inspections/components/planInfo.utils'
import { usePlan, useSavePlan } from '@/features/inspections/hooks/useInspectionData'
import { useInspectorConflicts } from '@/features/inspections/hooks/useInspectorConflicts'
import { usePlanActions } from '@/features/inspections/hooks/usePlanData'
import type { PlanAssignmentRequest, PlanResponse } from '@/features/inspections/inspection.types'
import { useOrgUnits } from '@/features/organizations/hooks/useOrganizations'
import { useNotify } from '@/hooks/useNotify'

interface Props {
  open: boolean
  plan?: PlanResponse
  onClose: () => void
}

interface FormValues extends PlanInfoValues {
  assignments: PlanAssignmentRequest[]
}

const KIND_HINT: Record<PlanKind, string> = {
  PERIODIC: 'Mỗi nhà hàng chọn một mẫu phiếu; duyệt xong tự sinh phiếu chấm đủ tiêu chí của mẫu (mã PER-…).',
  SURPRISE: 'Mỗi nhà hàng chọn chuyên đề cần soi (nhóm tiêu chí); duyệt xong tự sinh phiếu đột xuất (mã DX-…).',
}
/** Kỳ mặc định: tháng sau; hạn mặc định = cuối tháng của kỳ. */
const defaultPeriod = () => dayjs().add(1, 'month').startOf('month')

/** Lập / sửa kế hoạch kiểm tra tháng trong drawer toàn màn hình: thông tin chung, đội chuyên viên, bảng phân công. */
export function PlanFormModal({ open, plan, onClose }: Props) {
  const [form] = Form.useForm<FormValues>()
  /** Nhà hàng đang tick trong bảng phân công (chờ giao chuyên viên). */
  const [selectedRestaurants, setSelectedRestaurants] = useState<number[]>([])
  const save = useSavePlan()
  const { submit } = usePlanActions()
  const busy = save.isPending || submit.isPending
  /** Nút vừa bấm: để chỉ nút đó quay loading. */
  const [pendingSend, setPendingSend] = useState(false)
  const notify = useNotify()
  const isEdit = !!plan
  const planDetail = usePlan(open && plan ? plan.id : undefined)
  const deadline = Form.useWatch('deadline', form)
  const periodValue = (Form.useWatch('period', form) as dayjs.Dayjs | undefined)?.startOf('month')
  /** Khoảng từ hôm nay tới hạn: để đếm lịch của chuyên viên ở kế hoạch khác. */
  const period = useMemo<[dayjs.Dayjs, dayjs.Dayjs] | null>(() => (deadline ? [dayjs().startOf('day'), deadline] : null), [deadline])
  const assignments: PlanAssignmentRequest[] = Form.useWatch('assignments', form) ?? []
  const kind: PlanKind = Form.useWatch('inspectionKind', form) ?? 'PERIODIC'
  const surprise = kind === 'SURPRISE'
  const restaurants = useOrgUnits({ unitType: 'RESTAURANT', page: 0, size: 200, active: true })
  const restaurantName = useCallback(
    (id: number) => restaurants.data?.items.find((r) => r.id === id)?.name,
    [restaurants.data],
  )
  const conflicts = useInspectorConflicts(assignments, period, plan?.id, restaurantName)

  useEffect(() => {
    if (!open) return
    if (plan) {
      const p = planDetail.data ?? plan
      form.setFieldsValue({
        inspectionKind: p.inspectionKind === 'SURPRISE' ? 'SURPRISE' : 'PERIODIC',
        period: dayjs(p.startDate).startOf('month'),
        title: p.title,
        deadline: dayjs(p.endDate),
        notes: p.notes,
        assignments: (p.assignments ?? []).map((a) => ({
          restaurantId: a.restaurantId, inspectorId: a.inspectorId, templateId: a.templateId ?? null,
          topicGroupIds: a.topicGroupIds ?? [], criterionIds: a.criterionIds ?? [], scheduledDate: a.scheduledDate ?? null,
          deadline: a.deadline ?? null,
        })),
      })
    } else {
      const next = defaultPeriod()
      form.resetFields()
      form.setFieldsValue({
        inspectionKind: 'PERIODIC',
        period: next,
        title: defaultPlanTitle('PERIODIC', next),
        deadline: next.endOf('month'),
        assignments: [],
      })
    }
  }, [open, plan, planDetail.data, form])

  const missingScope = (a: PlanAssignmentRequest) => (surprise ? (!a.templateId && !a.topicGroupIds?.length) : !a.templateId)
  const incomplete = assignments.filter((a) => !a.inspectorId || missingScope(a)).length
  const inspectorCount = new Set(assignments.map((a) => a.inspectorId).filter(Boolean)).size

  /** Lưu kế hoạch; `sendForApproval` = lưu xong gửi luôn lên người có quyền phê duyệt. */
  const onSubmit = async (sendForApproval: boolean) => {
    setPendingSend(sendForApproval)
    let vals: FormValues
    try {
      vals = await form.validateFields()
    } catch {
      return
    }
    const list = vals.assignments ?? []
    const bad = list.findIndex((a) => !a.restaurantId || !a.inspectorId || missingScope(a))
    if (bad >= 0) return notify.error(`Dòng #${bad + 1} chưa đủ chuyên viên hoặc ${surprise ? 'phạm vi (mẫu đột xuất / chuyên đề)' : 'mẫu phiếu'}`)
    if (new Set(list.map((a) => a.restaurantId)).size !== list.length) {
      return notify.error('Có nhà hàng bị phân công trùng trong kế hoạch')
    }

    const periodStart = vals.period.startOf('month')
    // Sửa kế hoạch mà không đổi tháng → giữ ngày bắt đầu cũ (server giữ nguyên khi gửi null)
    const keepStart = isEdit && dayjs(plan.startDate).isSame(periodStart, 'month')
    const body = {
      title: vals.title,
      // Ngày bắt đầu = ngày 1 của kỳ kế hoạch: lỗi phát sinh trước ngày này tính là "lỗi tồn từ kỳ trước"
      startDate: keepStart ? null : periodStart.format('YYYY-MM-DD'),
      endDate: vals.deadline.format('YYYY-MM-DD'),
      notes: vals.notes,
      assignments: list.map((a) => (surprise ? { ...a, templateId: null } : { ...a, topicGroupIds: [], criterionIds: [] })),
    }
    let saved: PlanResponse
    try {
      saved = isEdit
        ? await save.mutateAsync({ id: plan.id, body })
        : await save.mutateAsync({ body: { ...body, planCode: null, inspectionKind: kind } })
    } catch (err: unknown) {
      return notify.error((err as { message?: string })?.message ?? 'Đã xảy ra lỗi')
    }
    if (!sendForApproval) {
      notify.success(isEdit ? 'Đã lưu thay đổi kế hoạch' : 'Đã lưu nháp kế hoạch kiểm tra')
      return onClose()
    }
    try {
      await submit.mutateAsync(saved.id)
      notify.success(`Đã lưu và gửi duyệt kế hoạch ${saved.planCode}`)
    } catch (err: unknown) {
      // Kế hoạch đã lưu nháp: đóng form để tránh tạo trùng khi bấm lại, gửi duyệt lại ở danh sách
      notify.error(`Đã lưu nháp ${saved.planCode} nhưng chưa gửi duyệt được: ${(err as { message?: string })?.message ?? 'Đã xảy ra lỗi'}`)
    }
    onClose()
  }

  return (
    <DetailDrawer
      open={open}
      onClose={onClose}
      afterClose={() => setSelectedRestaurants([])}
      maskClosable={false}
      closeText="Huỷ"
      icon={<CalendarOutlined />}
      title={isEdit ? `Chỉnh sửa kế hoạch ${plan.planCode}` : 'Lập kế hoạch kiểm tra'}
      subtitle={KIND_HINT[kind]}
      footerNote={
        <span className="plan-summary">
          <b>{assignments.length}</b> nhà hàng · <b>{inspectorCount}</b> chuyên viên
          {incomplete > 0 && <span className="plan-summary__warn"> · {incomplete} dòng chưa đủ thông tin</span>}
        </span>
      }
      actions={
        <>
          <Button disabled={busy && pendingSend} loading={busy && !pendingSend} onClick={() => void onSubmit(false)}>
            {isEdit ? 'Lưu thay đổi' : 'Lưu nháp'}
          </Button>
          <Button type="primary" icon={<SendOutlined />} disabled={busy && !pendingSend} loading={busy && pendingSend} onClick={() => void onSubmit(true)}>
            {isEdit ? 'Lưu & gửi duyệt' : 'Gửi duyệt'}
          </Button>
        </>
      }
    >
      <Spin spinning={isEdit && planDetail.isLoading}>
        <Form form={form} layout="vertical" className="plan-form">
          <PlanInfoFields form={form} kind={kind} isEdit={isEdit} />
          <div className="plan-layout">
            <Form.Item name="assignments" noStyle>
              <PlanAssignmentEditor
                kind={kind}
                otherLoad={conflicts.otherLoad}
                conflictDays={conflicts.conflictDays}
                selectedRestaurantIds={selectedRestaurants}
                onSelectRestaurants={setSelectedRestaurants}
                periodStart={periodValue}
                deadline={deadline}
              />
            </Form.Item>
          </div>
        </Form>
      </Spin>
    </DetailDrawer>
  )
}
