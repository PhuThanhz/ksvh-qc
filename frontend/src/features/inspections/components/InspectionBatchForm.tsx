import { Button, Form, Input, Segmented, Select } from 'antd'
import dayjs from 'dayjs'
import { useEffect, useState } from 'react'
import { SheetForm } from '@/components/data-entry/SheetForm'
import { FormSection } from '@/components/data-entry/FormSection'
import { useSession } from '@/features/auth'
import { useCriterionGroups } from '@/features/criteria/hooks/useCriteria'
import { useTemplates } from '@/features/criteria/hooks/useTemplates'
import { SURPRISE_SCOPE_OPTIONS } from './surpriseScope'
import { SurpriseCriteriaPicker } from './SurpriseCriteriaPicker'
import { useInspectionMutations, usePlans } from '@/features/inspections/hooks/useInspectionData'
import { INSPECTION_KIND_LABEL, INSPECTION_MODE_LABEL, type InspectionBatchCreateRequest } from '@/features/inspections/inspection.types'
import { useOrgUnits } from '@/features/organizations/hooks/useOrganizations'
import { useUsers } from '@/features/users/hooks/useUsers'
import { useNotify } from '@/hooks/useNotify'
import { PERMISSIONS, ROLES, usePermission } from '@/permissions'
import { BatchRestaurantSelector } from './batch/BatchRestaurantSelector'

interface Props {
  onSuccess: () => void
  onCancel: () => void
}

export function InspectionBatchForm({ onSuccess, onCancel }: Props) {
  const [form] = Form.useForm<InspectionBatchCreateRequest>()
  const { createBatch } = useInspectionMutations()
  const notify = useNotify()
  const { user } = useSession()
  const { can } = usePermission()
  const canPlan = can(PERMISSIONS.PLAN.CREATE)

  const plans = usePlans({ page: 0, size: 100, status: 'APPROVED' })
  const restaurants = useOrgUnits({ unitType: 'RESTAURANT', page: 0, size: 200, active: true })
  const templates = useTemplates({ page: 0, size: 200, active: true })
  const users = useUsers({ page: 0, size: 200, active: true, role: ROLES.KSVH_INSPECTOR })
  const groups = useCriterionGroups()
  const kind = Form.useWatch('inspectionType', form)
  const isPeriodic = kind !== 'SURPRISE'
  const selectedRestaurantIds = Form.useWatch('restaurantIds', form) ?? []
  const [topicGroupIds, setTopicGroupIds] = useState<number[]>([])
  const [criterionIds, setCriterionIds] = useState<number[]>([])

  const [batchSurpriseMode, setBatchSurpriseMode] = useState<'TEMPLATE' | 'TOPICS'>('TOPICS')

  useEffect(() => {
    const initialInspectorId = !canPlan && user?.id ? user.id : undefined
    form.setFieldsValue({
      codePrefix: `KT-${dayjs().format('YYYYMM')}`,
      inspectionType: 'PERIODIC',
      inspectionMode: 'ON_SITE',
      inspectorId: initialInspectorId,
      restaurantIds: [],
    })
  }, [form, canPlan, user])

  const onSubmit = async () => {
    let vals: InspectionBatchCreateRequest
    try {
      vals = await form.validateFields()
    } catch {
      return // Lỗi đã hiện ngay tại ô còn thiếu
    }
    try {
      if (!isPeriodic) {
        if (!vals.templateId && (!vals.criterionIds || vals.criterionIds.length === 0) && (!vals.topicGroupIds || vals.topicGroupIds.length === 0)) {
          notify.error('Vui lòng chọn mẫu phiếu hoặc ít nhất một chuyên đề/tiêu chí cần kiểm tra đột xuất')
          return
        }
      }
      const res = await createBatch.mutateAsync(
        isPeriodic
          ? { ...vals, inspectionMode: 'ON_SITE', topicGroupIds: undefined, criterionIds: undefined }
          : { ...vals, templateId: vals.templateId || undefined },
      )
      notify.success(`Đã khởi tạo thành công ${res.length} biên bản kiểm tra KSVH!`)
      onSuccess()
    } catch (err: unknown) {
      notify.error((err as { message?: string })?.message ?? 'Đã xảy ra lỗi khi tạo đợt hàng loạt')
    }
  }

  const changeSurpriseMode = (val: 'TEMPLATE' | 'TOPICS') => {
    setBatchSurpriseMode(val)
    if (val === 'TEMPLATE') {
      form.setFieldsValue({ criterionIds: undefined, topicGroupIds: undefined })
      setCriterionIds([])
      setTopicGroupIds([])
    } else {
      form.setFieldValue('templateId', undefined)
    }
  }
  const byTemplate = isPeriodic || batchSurpriseMode === 'TEMPLATE'
  const templateOptions = (templates.data?.items ?? [])
    .filter((t) => (isPeriodic ? t.inspectionType !== 'SURPRISE' : t.inspectionType === 'SURPRISE' || !t.inspectionType))
    .map((t) => ({
      value: t.id,
      label: `${t.code} - ${t.name} (${t.criterionCount} tiêu chí) ${t.companyName ? `[${t.companyName}]` : '[Dùng chung]'}`,
    }))

  return (
    <SheetForm form={form}>
      <FormSection title="Thông tin" hint="Mã từng phiếu = tiền tố + mã nhà hàng, VD: KT-202611-CH01.">
        <Form.Item name="inspectionType" label="Loại kiểm tra" rules={[{ required: true }]}>
          <Segmented
            options={(['PERIODIC', 'SURPRISE'] as const).map((k) => ({ value: k, label: INSPECTION_KIND_LABEL[k] }))}
            onChange={(val) => {
              if (val === 'PERIODIC') form.setFieldValue('inspectionMode', 'ON_SITE')
            }}
          />
        </Form.Item>
        <Form.Item name="codePrefix" label="Tiền tố mã" rules={[{ required: true, message: 'Vui lòng nhập tiền tố mã' }]}>
          <Input placeholder="VD: KT-202611" />
        </Form.Item>
        <Form.Item
          name="planId"
          label="Kế hoạch"
          rules={isPeriodic ? [{ required: true, message: 'Kiểm tra định kỳ bắt buộc chọn kế hoạch đã duyệt' }] : []}
        >
          <Select
            allowClear
            placeholder={isPeriodic ? 'Chọn kế hoạch đã duyệt' : 'Không bắt buộc'}
            options={plans.data?.items.map((p) => ({ value: p.id, label: `${p.planCode} - ${p.title}` }))}
          />
        </Form.Item>
        {!isPeriodic && (
          <Form.Item name="inspectionMode" label="Hình thức" rules={[{ required: true }]}>
            <Segmented options={(['ON_SITE', 'REMOTE'] as const).map((m) => ({ value: m, label: INSPECTION_MODE_LABEL[m] }))} />
          </Form.Item>
        )}
      </FormSection>

      <BatchRestaurantSelector form={form} restaurants={restaurants.data?.items ?? []} />

      <FormSection title="Nội dung kiểm tra">
        {!isPeriodic && (
          <Form.Item label="Chọn theo">
            <Segmented<'TEMPLATE' | 'TOPICS'> value={batchSurpriseMode} onChange={changeSurpriseMode} options={SURPRISE_SCOPE_OPTIONS} />
          </Form.Item>
        )}
        {byTemplate ? (
          <Form.Item name="templateId" label="Mẫu phiếu" rules={[{ required: true, message: 'Vui lòng chọn mẫu phiếu kiểm tra' }]}>
            <Select showSearch={{ optionFilterProp: 'label' }} placeholder="Chọn mẫu phiếu" options={templateOptions} />
          </Form.Item>
        ) : (
          <SurpriseCriteriaPicker
            groups={(groups.data ?? []).filter((g) => g.active)}
            selectedGroupIds={topicGroupIds}
            selectedCriterionIds={criterionIds}
            onChange={(cIds, gIds) => {
              setCriterionIds(cIds)
              setTopicGroupIds(gIds)
              form.setFieldsValue({ criterionIds: cIds, topicGroupIds: gIds })
            }}
          />
        )}
      </FormSection>
      <Form.Item name="criterionIds" noStyle />
      <Form.Item name="topicGroupIds" noStyle />

      <FormSection title="Phân công" hint={canPlan ? undefined : 'Bạn chỉ tạo được phiếu cho chính mình.'}>
        <Form.Item name="inspectorId" label="Chuyên viên" rules={[{ required: true, message: 'Vui lòng phân công chuyên viên' }]}>
          <Select
            showSearch={{ optionFilterProp: 'label' }}
            placeholder="Chọn chuyên viên"
            disabled={!canPlan}
            options={
              !canPlan && user
                ? [{ value: user.id, label: `${user.fullName} (${user.username})` }]
                : users.data?.items.map((u) => ({ value: u.id, label: `${u.fullName} (${u.username})` }))
            }
          />
        </Form.Item>
        <Form.Item name="notes" label="Ghi chú">
          <Input.TextArea autoSize={{ minRows: 1, maxRows: 6 }} placeholder="Không bắt buộc" />
        </Form.Item>
      </FormSection>

      <div className="sheet-actions">
        <Button onClick={onCancel}>Huỷ</Button>
        <Button type="primary" onClick={onSubmit} loading={createBatch.isPending}>
          {selectedRestaurantIds.length > 0 ? `Tạo ${selectedRestaurantIds.length} phiếu` : 'Tạo phiếu'}
        </Button>
      </div>
    </SheetForm>
  )
}
