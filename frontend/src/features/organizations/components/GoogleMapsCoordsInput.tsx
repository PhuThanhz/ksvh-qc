import { LinkOutlined, SearchOutlined } from '@ant-design/icons'
import { Button, Flex, Input } from 'antd'
import { useState } from 'react'
import { useWatch, type Control, type UseFormSetValue } from 'react-hook-form'
import { useNotify } from '@/components/feedback/useNotify'
import type { OrgUnitFormValues } from '@/features/organizations/schemas/organization.schema'
import { googleMapsSearchUrl, parseGoogleMapsCoords } from '@/utils/google-maps-coords'

export interface GoogleMapsCoordsInputProps {
  control: Control<OrgUnitFormValues>
  setValue: UseFormSetValue<OrgUnitFormValues>
}

/**
 * Ô dán link Google Maps (hoặc toạ độ "lat, lng") → tự điền Vĩ độ / Kinh độ.
 * Nút bên cạnh: chưa có toạ độ thì mở sẵn tìm kiếm theo tên + địa chỉ đang nhập, có rồi thì mở bản đồ để kiểm tra.
 */
export function GoogleMapsCoordsInput({ control, setValue }: GoogleMapsCoordsInputProps) {
  const notify = useNotify()
  const [text, setText] = useState('')
  const [error, setError] = useState<string>()
  const name = useWatch({ control, name: 'name' })
  const address = useWatch({ control, name: 'address' })
  const [lat, lng] = useWatch({ control, name: ['latitude', 'longitude'] })
  const located = lat !== null && lng !== null
  const query = [name, address].filter((v) => v && String(v).trim()).join(', ')

  const apply = (value: string) => {
    setText(value)
    if (!value.trim()) return setError(undefined)
    const r = parseGoogleMapsCoords(value)
    if (!r.ok) return setError(r.reason)
    setError(undefined)
    setValue('latitude', r.coords.lat, { shouldDirty: true, shouldValidate: true })
    setValue('longitude', r.coords.lng, { shouldDirty: true, shouldValidate: true })
    if (r.outsideVietnam) notify.warning(`Đã điền ${r.coords.lat}, ${r.coords.lng} – toạ độ nằm ngoài Việt Nam, kiểm tra lại link`)
    else notify.success(`Đã điền toạ độ ${r.coords.lat}, ${r.coords.lng}`)
    setText('')
  }

  return (
    <Flex vertical gap={4} className="sheet-block">
      <Flex gap={8}>
        <Input
          variant="filled"
          allowClear
          prefix={<LinkOutlined />}
          placeholder="Dán link Google Maps để tự điền toạ độ"
          value={text}
          status={error ? 'warning' : undefined}
          // Chỉ đọc khi dán / Enter / rời ô – không đọc từng ký tự để tránh điền sai khi đang gõ dở
          onChange={(e) => {
            setText(e.target.value)
            setError(undefined)
          }}
          onPaste={(e) => {
            e.preventDefault()
            apply(e.clipboardData.getData('text'))
          }}
          onPressEnter={() => apply(text)}
          onBlur={() => text.trim() && apply(text)}
        />
        <Button
          icon={<SearchOutlined />}
          disabled={!located && !query}
          href={located ? `https://www.google.com/maps?q=${lat},${lng}` : query ? googleMapsSearchUrl(query) : undefined}
          target="_blank"
          rel="noopener noreferrer"
        >
          {located ? 'Xem bản đồ' : 'Tìm trên Maps'}
        </Button>
      </Flex>
      {error && <span style={{ fontSize: 12.5, color: '#b45309' }}>{error}</span>}
    </Flex>
  )
}
