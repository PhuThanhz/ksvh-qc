import { SettingOutlined } from '@ant-design/icons'
import { ConfigProvider, Menu, type MenuProps } from 'antd'
import { memo, useCallback, useMemo } from 'react'
import { useLocation, useNavigate, useNavigation } from 'react-router'
import type { MenuEntry } from '@/components/layout/menu.types'
import { usePermission } from '@/permissions'

export interface SidebarProps {
  menu: readonly MenuEntry[]
  onSelect?: () => void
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
      fontSize: 13.5,
      iconSize: 16,
      itemHeight: 36,
      itemMarginBlock: 2,
      itemMarginInline: 8,
      itemBorderRadius: 6,
      groupTitleColor: 'rgba(255, 255, 255, 0.45)',
    },
  },
}

/**
 * Menu sinh từ cấu hình, tự lọc theo quyền. Mục có `group` được gom thành menu con (mở sẵn),
 * nhóm không còn mục nào đủ quyền thì ẩn. Mục đang chọn = mục có path dài nhất khớp URL.
 * Được memoize để tránh duyệt lại mảng và tạo mới cấu trúc Menu trên mỗi lần render layout.
 */
export const Sidebar = memo(function Sidebar({ menu, onSelect }: SidebarProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const navigation = useNavigation()
  // Đang chuyển trang: tô sáng ngay mục vừa bấm, không đợi trang mới tải xong.
  const pathname = navigation.location?.pathname ?? location.pathname
  const { allows } = usePermission()

  const { items, defaultOpenKeys, selected } = useMemo(() => {
    const visible = menu.filter((m) => allows(m.access))
    const selectedPath = visible
      .filter((m) => pathname === m.path || pathname.startsWith(`${m.path}/`))
      .sort((a, b) => b.path.length - a.path.length)[0]?.path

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
        menuItems.push({ key: groupKey(m.group), icon: m.groupIcon ?? <SettingOutlined />, label: m.group, children })
      }
      children.push(item)
    }

    return {
      items: menuItems,
      defaultOpenKeys: [...groups.keys()].map(groupKey),
      selected: selectedPath,
    }
  }, [menu, allows, pathname])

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
        defaultOpenKeys={defaultOpenKeys}
        items={items}
        onClick={handleMenuClick}
        style={{
          borderInlineEnd: 'none',
          paddingInline: 4,
          paddingTop: 6,
          background: 'transparent',
          userSelect: 'none',
        }}
      />
    </ConfigProvider>
  )
})
