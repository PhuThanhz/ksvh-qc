import { ApartmentOutlined, BankOutlined, BarcodeOutlined, EnvironmentOutlined, FormOutlined, PoweroffOutlined, ShopOutlined } from '@ant-design/icons'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from 'antd'
import { useEffect, useMemo } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { FormInput } from '@/components/data-entry/FormInput'
import { FormSection } from '@/components/data-entry/FormSection'
import { FormSelect } from '@/components/data-entry/FormSelect'
import { FormSwitch } from '@/components/data-entry/FormSwitch'
import { SheetForm } from '@/components/data-entry/SheetForm'
import { TileField } from '@/components/data-entry/TileField'
import { DetailDrawer } from '@/components/feedback/detail'
import { useNotify } from '@/components/feedback/useNotify'
import { EMPTY_ORG_UNIT, toOrgUnitFormValues, toOrgUnitPayload } from '@/features/organizations/components/orgUnitForm.mapper'
import { RestaurantFormSection } from '@/features/organizations/components/RestaurantFormSection'
import { useCompanies, useSaveOrgUnit } from '@/features/organizations/hooks/useOrganizations'
import { ORG_UNIT_TYPE_LABEL, type OrgUnit, type OrgUnitType } from '@/features/organizations/organizations.types'
import { orgUnitSchema, type OrgUnitFormValues } from '@/features/organizations/schemas/organization.schema'
import { applyFieldErrors, getErrorMessage } from '@/lib/http'

const COMPANY_OPTIONS_SIZE = 100
const TYPE_OPTIONS = (['RESTAURANT', 'DEPARTMENT'] as const).map((value) => ({ value, label: ORG_UNIT_TYPE_LABEL[value] }))

export interface OrgUnitFormModalProps {
  open: boolean
  unit?: OrgUnit
  onClose: () => void
}

/** Thêm / sửa đơn vị (nhà hàng, phòng ban) trong drawer dùng chung toàn hệ thống. */
export function OrgUnitFormModal({ open, unit, onClose }: OrgUnitFormModalProps) {
  const notify = useNotify()
  const save = useSaveOrgUnit()
  const companies = useCompanies({ page: 0, size: COMPANY_OPTIONS_SIZE, active: true }, open)
  const { control, handleSubmit, reset, setError, setValue } = useForm<OrgUnitFormValues>({
    resolver: zodResolver(orgUnitSchema),
    defaultValues: EMPTY_ORG_UNIT,
  })
  const unitType = useWatch({ control, name: 'unitType' })
  const isRestaurant = unitType === 'RESTAURANT'
  const isDepartment = unitType === 'DEPARTMENT'

  useEffect(() => {
    if (open) reset(unit ? toOrgUnitFormValues(unit) : EMPTY_ORG_UNIT)
  }, [open, unit, reset])

  // Công ty đã ngưng hoạt động không nằm trong danh sách chọn nhưng vẫn phải hiện tên khi sửa đơn vị cũ.
  const companyOptions = useMemo(() => {
    const list = (companies.data?.items ?? []).map((c) => ({ value: c.id, label: c.name }))
    if (unit && !list.some((o) => o.value === unit.companyId)) {
      list.unshift({ value: unit.companyId, label: unit.companyName })
    }
    return list
  }, [companies.data, unit])

  const typeIcon = isDepartment ? <ApartmentOutlined /> : <ShopOutlined />
  const itemLabel = isDepartment ? 'phòng ban' : 'nhà hàng'

  const onSubmit = handleSubmit((values) =>
    save.mutate(
      { id: unit?.id, body: toOrgUnitPayload(values) },
      {
        onSuccess: () => {
          notify.success(unit ? `Đã cập nhật ${itemLabel}` : `Đã thêm ${itemLabel}`)
          onClose()
        },
        onError: (err) => {
          if (!applyFieldErrors(err, setError)) notify.error(getErrorMessage(err))
        },
      },
    ),
  )

  return (
    <DetailDrawer
      open={open}
      onClose={onClose}
      fit
      form
      maskClosable={false}
      closeText="Huỷ"
      icon={typeIcon}
      title={unit ? `Chỉnh sửa ${itemLabel}` : 'Thêm nhà hàng / phòng ban'}
      subtitle={unit ? `${unit.code} – ${unit.name}` : undefined}
      actions={
        <Button type="primary" loading={save.isPending} onClick={() => void onSubmit()}>
          {unit ? 'Lưu thay đổi' : 'Lưu'}
        </Button>
      }
    >
      <SheetForm stacked className="org-unit-form" onSubmit={() => void onSubmit()}>
        <FormSection>
          <div className="sheet-cols">
            <TileField icon={<BarcodeOutlined />}>
              <FormInput
                control={control}
                name="code"
                label="Mã nhà hàng / phòng ban"
                required
                maxLength={30}
                placeholder={isDepartment ? 'VD: PKT-BT' : 'VD: COCO-CRM'}
                autoFocus={!unit}
              />
            </TileField>
            <TileField icon={typeIcon}>
              <FormSelect<OrgUnitFormValues, OrgUnitType>
                control={control}
                name="unitType"
                label="Loại"
                required
                placeholder="Chọn loại"
                options={TYPE_OPTIONS}
              />
            </TileField>
          </div>
          <TileField icon={<FormOutlined />}>
            <FormInput
              control={control}
              name="name"
              label="Tên"
              required
              maxLength={200}
              placeholder={isDepartment ? 'VD: Phòng Kế toán' : 'VD: Marukame Udon Bến Thành'}
            />
          </TileField>
          <TileField icon={<BankOutlined />}>
            <FormSelect<OrgUnitFormValues, number>
              control={control}
              name="companyId"
              label="Công ty"
              required
              showSearch={{ optionFilterProp: 'label' }}
              placeholder="Chọn công ty"
              loading={companies.isFetching}
              options={companyOptions}
              classNames={{ popup: { root: 'full-name-popup' } }}
            />
          </TileField>
          <TileField icon={<EnvironmentOutlined />}>
            <FormInput control={control} name="address" label="Địa chỉ" maxLength={500} placeholder="Số nhà, đường, phường, quận" />
          </TileField>
          <TileField icon={<PoweroffOutlined />}>
            <FormSwitch control={control} name="active" label="Đang hoạt động" />
          </TileField>
        </FormSection>

        {/* Chỉ nhà hàng mới có vị trí check-in và quy tắc nâng mức */}
        {isRestaurant && <RestaurantFormSection key={unit?.id ?? 'new'} control={control} setValue={setValue} unit={unit} />}
      </SheetForm>
    </DetailDrawer>
  )
}
