import { Button, Flex } from 'antd'

interface Props {
  /** Các khoá ảnh đã tải, ngăn nhau bằng dấu phẩy (Form.Item tự truyền). */
  value?: string
  loading: boolean
  onSelect: () => void
}

/** Ô ảnh bằng chứng trong form: hiện số ảnh đã tải và nút tải thêm. Chỉ nhận ảnh tải qua ứng dụng. */
export function PhotoUploadInput({ value, loading, onSelect }: Props) {
  const count = value ? value.split(',').filter((k) => k.trim()).length : 0
  return (
    <Flex align="center" justify="space-between" gap={12} className="sheet-upload">
      <span className={count ? undefined : 'is-empty'}>{count ? `${count} ảnh đã tải` : 'Chưa có ảnh'}</span>
      <Button loading={loading} onClick={onSelect}>
        {count ? 'Tải thêm' : 'Tải ảnh'}
      </Button>
    </Flex>
  )
}
