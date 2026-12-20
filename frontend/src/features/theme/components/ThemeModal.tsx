import { CheckOutlined, LinkOutlined, PlusOutlined } from '@ant-design/icons'
import { Button, Input, Upload } from 'antd'
import { useMemo, useState, type CSSProperties } from 'react'
import { SegmentedTabs } from '@/components/data-entry/SegmentedTabs'
import { SheetModal } from '@/components/feedback/SheetModal'
import { useNotify } from '@/components/feedback/useNotify'
import { AMBIENT_PRESETS, DEFAULT_PRESET_ID } from '../ambient.presets'
import { useAmbientStore } from '../ambient.store'
import type { AmbientCollection } from '../ambient.types'

export interface ThemeModalProps {
  open: boolean
  onClose: () => void
}

const COLLECTION_OPTIONS: { label: string; value: AmbientCollection }[] = [
  { label: 'Tất cả', value: 'all' },
  { label: 'Dải màu', value: 'apple-aura' },
  { label: 'Khối 3D', value: 'apple-3d' },
  { label: 'Núi', value: 'california' },
  { label: 'Thiên nhiên', value: 'nature-studio' },
  { label: 'Có sẵn', value: 'classic' },
]

interface WallpaperTileProps {
  name: string
  cover: CSSProperties
  selected: boolean
  onSelect: () => void
}

function WallpaperTile({ name, cover, selected, onSelect }: WallpaperTileProps) {
  return (
    <button type="button" className="wallpaper-tile" aria-pressed={selected} onClick={onSelect}>
      <span className="wallpaper-tile__cover" style={cover}>
        {selected && (
          <span className="wallpaper-tile__check" aria-hidden="true">
            <CheckOutlined />
          </span>
        )}
      </span>
      <span className="wallpaper-tile__name">{name}</span>
    </button>
  )
}

/** Hộp chọn hình nền: lưới ảnh có sẵn, ô đầu tiên để tải ảnh riêng, bên dưới là dán đường dẫn ảnh. */
export function ThemeModal({ open, onClose }: ThemeModalProps) {
  const notify = useNotify()
  const currentThemeId = useAmbientStore((s) => s.currentThemeId)
  const customImageUrl = useAmbientStore((s) => s.customImageUrl)
  const setTheme = useAmbientStore((s) => s.setTheme)
  const setCustomImageUrl = useAmbientStore((s) => s.setCustomImageUrl)
  // Ảnh tải từ máy lưu dạng data URL rất dài, không đưa vào ô dán đường dẫn.
  const [customInput, setCustomInput] = useState(customImageUrl.startsWith('data:') ? '' : customImageUrl)
  const [collection, setCollection] = useState<AmbientCollection>('all')

  const visiblePresets = useMemo(
    () => (collection === 'all' ? AMBIENT_PRESETS : AMBIENT_PRESETS.filter((p) => p.collection === collection)),
    [collection],
  )

  const done = () => {
    notify.success('Đã đổi hình nền')
    onClose()
  }
  const chooseTheme = (id: string) => {
    setTheme(id)
    done()
  }
  const chooseCustom = (url: string) => {
    setCustomImageUrl(url)
    done()
  }

  const onUpload = (file: File) => {
    if (!file.type.startsWith('image/')) {
      notify.error('Vui lòng chọn file hình ảnh (PNG, JPG, WebP)')
      return false
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') chooseCustom(reader.result)
    }
    reader.onerror = () => notify.error('Không đọc được file ảnh, vui lòng thử lại')
    reader.readAsDataURL(file)
    return false
  }

  const url = customInput.trim()

  return (
    <SheetModal
      title="Hình nền"
      open={open}
      onCancel={onClose}
      width={880}
      className="wallpaper-modal"
      footer={
        currentThemeId === DEFAULT_PRESET_ID ? null : (
          <Button onClick={() => chooseTheme(DEFAULT_PRESET_ID)}>Về mặc định</Button>
        )
      }
    >
      <SegmentedTabs
        label="Bộ sưu tập hình nền"
        value={collection}
        options={COLLECTION_OPTIONS}
        onChange={setCollection}
      />

      <div className="wallpaper-grid">
        <Upload className="wallpaper-upload" beforeUpload={onUpload} showUploadList={false} accept="image/*">
          <button type="button" className="wallpaper-tile">
            <span className="wallpaper-tile__cover wallpaper-tile__cover--add">
              <PlusOutlined />
            </span>
            <span className="wallpaper-tile__name">Tải ảnh lên</span>
          </button>
        </Upload>
        {customImageUrl && (
          <WallpaperTile
            name="Ảnh của bạn"
            cover={{ backgroundImage: `url(${JSON.stringify(customImageUrl)})` }}
            selected={currentThemeId === 'custom'}
            onSelect={() => chooseCustom(customImageUrl)}
          />
        )}
        {visiblePresets.map((p) => (
          <WallpaperTile
            key={p.id}
            name={p.name}
            cover={p.thumbnail ? { backgroundImage: `url("${p.thumbnail}")` } : { background: p.gradient }}
            selected={currentThemeId === p.id}
            onSelect={() => chooseTheme(p.id)}
          />
        ))}
      </div>

      <div className="wallpaper-link">
        <Input
          prefix={<LinkOutlined />}
          placeholder="Hoặc dán đường dẫn ảnh (https://…)"
          aria-label="Đường dẫn ảnh"
          value={customInput}
          onChange={(e) => setCustomInput(e.target.value)}
          onPressEnter={() => url && chooseCustom(url)}
        />
        <Button type="primary" disabled={!url} onClick={() => chooseCustom(url)}>
          Dùng ảnh này
        </Button>
      </div>
    </SheetModal>
  )
}
