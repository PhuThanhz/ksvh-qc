import { AimOutlined } from '@ant-design/icons'
import { Button } from 'antd'
import { useEffect } from 'react'
import type { Control, UseFormSetValue } from 'react-hook-form'
import { FormNumber } from '@/components/data-entry/FormNumber'
import { FormSection } from '@/components/data-entry/FormSection'
import { useNotify } from '@/components/feedback/useNotify'
import { GoogleMapsCoordsInput } from '@/features/organizations/components/GoogleMapsCoordsInput'
import type { OrgUnit } from '@/features/organizations/organizations.types'
import type { OrgUnitFormValues } from '@/features/organizations/schemas/organization.schema'
import { useGeolocation } from '@/hooks/useGeolocation'

export interface RestaurantFormSectionProps {
  control: Control<OrgUnitFormValues>
  setValue?: UseFormSetValue<OrgUnitFormValues>
  unit?: OrgUnit
}

/**
 * Nhóm trường nhập liệu riêng cho đơn vị Nhà hàng (GPS, bán kính – GPS chưa bắt buộc).
 * CHT / OBM không chọn ở đây: gán ở màn Người dùng (chọn nhà hàng phụ trách) hoặc file Excel.
 */
export function RestaurantFormSection({ control, setValue, unit }: RestaurantFormSectionProps) {
  const { status, fix, error, locate } = useGeolocation()
  const notify = useNotify()

  useEffect(() => {
    if (fix && setValue) {
      setValue('latitude', Number(fix.lat.toFixed(6)), { shouldDirty: true, shouldValidate: true })
      setValue('longitude', Number(fix.lng.toFixed(6)), { shouldDirty: true, shouldValidate: true })
      notify.success(`Đã lấy toạ độ: ${fix.lat.toFixed(6)}, ${fix.lng.toFixed(6)} (sai số ±${Math.round(fix.accuracy)}m)`)
    }
  }, [fix, setValue, notify])

  useEffect(() => {
    if (error) notify.error(error)
  }, [error, notify])

  return (
    <>
      <FormSection
        title="Định vị và bán kính check-in"
        extra={
          setValue && (
            <Button icon={<AimOutlined />} loading={status === 'locating'} onClick={locate}>
              Lấy toạ độ hiện tại
            </Button>
          )
        }
      >
        {unit && (
          <div className="form-note">
            Cửa hàng trưởng: <b>{unit.storeManager?.fullName ?? 'Chưa gán'}</b>
            {' · '}
            OBM phụ trách: <b>{unit.obm?.fullName ?? 'Chưa gán'}</b>
            {' '}(phân công tại trang Người dùng)
          </div>
        )}

        {setValue && <GoogleMapsCoordsInput control={control} setValue={setValue} />}

            <FormNumber
              control={control}
              name="latitude"
              label="Vĩ độ"
              min={-90}
              max={90}
              step={0.000001}
              precision={6}
              placeholder="VD: 10.772400"
            />
            <FormNumber
              control={control}
              name="longitude"
              label="Kinh độ"
              min={-180}
              max={180}
              step={0.000001}
              precision={6}
              placeholder="VD: 106.696100"
            />
            <FormNumber
              control={control}
              name="checkinRadiusM"
              label="Bán kính hợp lệ (mét)"
              min={10}
              max={5000}
              step={10}
              precision={0}
              placeholder="Mặc định 100m"
            />
      </FormSection>

      <FormSection title="Quy tắc nâng mức rủi ro riêng" hint="Không bắt buộc. Để trống thì dùng quy tắc chung.">
        <FormNumber
          control={control}
          name="escalationThreshold"
          label="Nâng mức từ lần tái phạm"
          min={2}
          max={50}
          precision={0}
          placeholder="Theo quy tắc chung"
        />
        <FormNumber
          control={control}
          name="escalationStep"
          label="Số bậc nâng mỗi lần (+)"
          min={1}
          max={4}
          precision={0}
          placeholder="Theo quy tắc chung"
        />
        <FormNumber
          control={control}
          name="escalationResetMonths"
          label="Chu kỳ hoàn nguyên (tháng)"
          min={1}
          max={24}
          precision={0}
          placeholder="Theo quy tắc chung"
        />
      </FormSection>
    </>
  )
}
