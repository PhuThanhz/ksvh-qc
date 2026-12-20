import { AimOutlined } from '@ant-design/icons'
import { Button } from 'antd'
import { useEffect } from 'react'
import type { Control, UseFormSetValue } from 'react-hook-form'
import { FormNumber } from '@/components/data-entry/FormNumber'
import { FormSection } from '@/components/data-entry/FormSection'
import { useNotify } from '@/components/feedback/useNotify'
import { EscalationRuleFields } from '@/features/organizations/components/EscalationRuleFields'
import { GoogleMapsCoordsInput } from '@/features/organizations/components/GoogleMapsCoordsInput'
import type { OrgUnit } from '@/features/organizations/organizations.types'
import type { OrgUnitFormValues } from '@/features/organizations/schemas/organization.schema'
import { useGeolocation } from '@/hooks/useGeolocation'

export interface RestaurantFormSectionProps {
  control: Control<OrgUnitFormValues>
  setValue: UseFormSetValue<OrgUnitFormValues>
  unit?: OrgUnit
}

/**
 * Phần chỉ có ở Nhà hàng: vị trí check-in (chưa bắt buộc) và quy tắc nâng mức riêng.
 * CHT / OBM không chọn ở đây: gán ở màn Người dùng (chọn nhà hàng phụ trách) hoặc file Excel.
 */
export function RestaurantFormSection({ control, setValue, unit }: RestaurantFormSectionProps) {
  const { status, fix, error, locate } = useGeolocation()
  const notify = useNotify()

  useEffect(() => {
    if (!fix) return
    setValue('latitude', Number(fix.lat.toFixed(6)), { shouldDirty: true, shouldValidate: true })
    setValue('longitude', Number(fix.lng.toFixed(6)), { shouldDirty: true, shouldValidate: true })
    notify.success(`Đã lấy toạ độ: ${fix.lat.toFixed(6)}, ${fix.lng.toFixed(6)} (sai số ±${Math.round(fix.accuracy)}m)`)
  }, [fix, setValue, notify])

  useEffect(() => {
    if (error) notify.error(error)
  }, [error, notify])

  return (
    <div className={unit ? undefined : 'unit-reveal'}>
      <FormSection
        title="Vị trí check-in"
        extra={<Button icon={<AimOutlined />} loading={status === 'locating'} onClick={locate}>Lấy vị trí hiện tại</Button>}
      >
        <GoogleMapsCoordsInput control={control} setValue={setValue} />
        <div className="sheet-cols sheet-cols--3">
          <FormNumber control={control} name="latitude" label="Vĩ độ" min={-90} max={90} step={0.000001} precision={6} placeholder="10.772400" />
          <FormNumber control={control} name="longitude" label="Kinh độ" min={-180} max={180} step={0.000001} precision={6} placeholder="106.696100" />
          <FormNumber control={control} name="checkinRadiusM" label="Bán kính" min={10} max={5000} step={10} precision={0} placeholder="100" suffix="m" />
        </div>
      </FormSection>

      <EscalationRuleFields control={control} setValue={setValue} />

      {unit && (
        <FormSection title="Người phụ trách" hint="Phân công tại trang Người dùng.">
          <dl className="unit-people">
            <div><dt>Cửa hàng trưởng</dt><dd>{unit.storeManager?.fullName ?? 'Chưa gán'}</dd></div>
            <div><dt>OBM</dt><dd>{unit.obm?.fullName ?? 'Chưa gán'}</dd></div>
          </dl>
        </FormSection>
      )}
    </div>
  )
}
