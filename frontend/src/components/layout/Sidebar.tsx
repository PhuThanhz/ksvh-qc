import { SettingOutlined } from '@ant-design/icons'
import { ConfigProvider, Menu, type MenuProps } from 'antd'
import { memo, useCallback, useMemo, useState } from 'react'
import { useLocation, useNavigate, useNavigation } from 'react-router'
import { findActiveEntry } from '@/components/layout/active-menu'
import type { MenuEntry } from '@/components/layout/menu.types'
import { usePermission } from '@/permissions'

export interface SidebarProps {
  menu: readonly MenuEntry[]
  onSelect?: () => void
  /** Sidebar đang thu gọn: nhóm mở dạng popup khi rê chuột thay vì xổ xuống. */
  collapsed?: boolean
  /** iPad dọc: ngăn kéo đủ cao nên bày sẵn mọi mục theo nhóm, chạm một lần là tới. */
  sections?: boolean
}

type MenuItem = NonNullable<MenuProps['items']>[number]

const groupKey = (label: string) => `group:${label}`

/** Theme token phẳng, thanh thoát cho Menu Sidebar (phẳng, không bóng đổ 3D) */
const sidebarMenuTheme = {
  components: {
    Menu: {
      itemColor: 'rgba(255, 255, 255, 0.75)',
      itemHoverColor: '#ffffff',
      itemHoverBg: 'rgba(255, 255, 255, 0.08)',
      itemSelectedColor: '#ffffff',
      itemSelectedBg: 'rgba(255, 255, 255, 0.16)',
      subMenuItemBg: 'transparent',
      itemBg: 'transparent',
      // Popup menu con khi sidebar thu gọn: nền tối để chữ trắng đọc được
      popupBg: '#1a2042',
      fontSize: 13.5,
      iconSize: 16,
      itemHeight: 36,
      itemMarginBlock: 2,
      itemMarginInline: 4, // khớp lề trong CSS để mục đang chọn cách đều hai mép
      itemBorderRadius: 6,
      groupTitleColor: 'rgba(255, 255, 255, 0.45)',
    },
  },
}

/**
 * Menu sinh từ cấu hình, tự lọc theo quyền. Mục có `group` được gom thành menu con; chỉ nhóm chứa trang hiện tại mở sẵn,
 * nhóm không còn mục nào đủ quyền thì ẩn. Mục đang chọn = mục có path dài nhất khớp URL.
 * Được memoize để tránh duyệt lại mảng và tạo mới cấu trúc Menu trên mỗi lần render layout.
 */
export const Sidebar = memo(function Sidebar({ menu, onSelect, collapsed = false, sections = false }: SidebarProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const navigation = useNavigation()
  // Đang chuyển trang: tô sáng ngay mục vừa bấm, không đợi trang mới tải xong.
  const pathname = navigation.location?.pathname ?? location.pathname
  const { allows } = usePermission()

  const { items, activeGroup, selected } = useMemo(() => {
    const visible = menu.filter((m) => allows(m.access))
    const current = findActiveEntry(visible, pathname)

    const menuItems: MenuItem[] = []
    const groups = new Map<string, MenuItem[]>()
    for (const m of visible) {
      const item: MenuItem = { key: m.path, icon: m.icon, label: m.label }
      if (!m.group) {
        menuItems.push(item)
        continue
      }
      let children = groups.get(m.group)
      if (!children) {
        children = []
        groups.set(m.group, children)
        menuItems.push(
          sections
            ? { key: groupKey(m.group), type: 'group', label: m.group, children }
            : { key: groupKey(m.group), icon: m.groupIcon ?? <SettingOutlined />, label: m.group, children },
        )
      }
      children.push(item)
    }

    return {
      items: menuItems,
      activeGroup: current?.group ? groupKey(current.group) : null,
      selected: current?.path,
    }
  }, [menu, allows, pathname, sections])

  // Nhớ riêng nhóm đang xổ (mở rộng) và popup (thu gọn) để mở rộng lại vẫn giữ nguyên các nhóm đã mở.
  const [inlineKeys, setInlineKeys] = useState<string[]>(activeGroup ? [activeGroup] : [])
  const [popupKeys, setPopupKeys] = useState<string[]>([])
  const [lastGroup, setLastGroup] = useState(activeGroup)
  if (activeGroup !== lastGroup) {
    setLastGroup(activeGroup)
    if (activeGroup && !inlineKeys.includes(activeGroup)) setInlineKeys([...inlineKeys, activeGroup])
  }

  const selectedKeys = useMemo(() => (selected ? [selected] : []), [selected])

  const handleMenuClick: MenuProps['onClick'] = useCallback(
    (e: { key: string }) => {
      navigate(e.key)
      onSelect?.()
    },
    [navigate, onSelect],
  )

  return (
    <ConfigProvider theme={sidebarMenuTheme}>
      <Menu
        mode="inline"
        inlineIndent={16}
        selectedKeys={selectedKeys}
        openKeys={collapsed ? popupKeys : inlineKeys}
        onOpenChange={collapsed ? setPopupKeys : setInlineKeys}
        items={items}
        onClick={handleMenuClick}
        style={{
          borderInlineEnd: 'none',
          paddingInline: 4,
          paddingTop: 12,
          background: 'transparent',
          userSelect: 'none',
        }}
      />
    </ConfigProvider>
  )
})
