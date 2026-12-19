import type { ThemeConfig } from 'antd'

/** Màu nhấn chính: xanh dương chuẩn Bitrix/Tailwind đồng bộ web admin và mobile /qc */
export const BRAND_PRIMARY = '#2563eb'

export const antdTheme: ThemeConfig = {
  token: {
    colorPrimary: BRAND_PRIMARY,
    colorInfo: '#0284c7',
    colorSuccess: '#16a34a',
    colorWarning: '#d97706',
    colorError: '#dc2626',
    colorLink: '#0f172a',
    colorLinkHover: '#2563eb',
    colorLinkActive: '#1e40af',

    colorPrimaryBg: 'rgba(37, 99, 235, 0.06)',
    colorPrimaryBgHover: 'rgba(37, 99, 235, 0.10)',
    colorPrimaryBorder: 'rgba(37, 99, 235, 0.20)',
    colorPrimaryBorderHover: 'rgba(37, 99, 235, 0.35)',
    colorPrimaryHover: '#1d4ed8',
    colorPrimaryActive: '#1e40af',

    controlItemBgActive: 'rgba(37, 99, 235, 0.08)',
    controlItemBgActiveHover: 'rgba(37, 99, 235, 0.12)',
    controlItemBgHover: 'rgba(15, 23, 42, 0.04)',
    controlOutline: 'rgba(100, 116, 139, 0.15)',

    colorTextBase: '#0f172a',
    colorTextSecondary: '#475569',
    colorTextPlaceholder: '#94a3b8',
    colorBorder: 'rgba(15, 23, 42, 0.07)',
    colorBorderSecondary: 'rgba(15, 23, 42, 0.045)',
    colorBgLayout: 'transparent',
    colorBgContainer: '#ffffff',

    borderRadius: 8,
    fontSize: 14,
    controlHeight: 36,
    fontFamily:
      "'Inter Variable', -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', Roboto, sans-serif",
  },
  components: {
    Card: {
      colorBorderSecondary: 'rgba(15, 23, 42, 0.08)',
      boxShadowTertiary: '0 1px 3px rgba(0, 0, 0, 0.04), 0 4px 16px -2px rgba(0, 0, 0, 0.04)',
      borderRadiusLG: 18,
    },
    Select: {
      optionSelectedBg: 'rgba(15, 23, 42, 0.06)',
      optionSelectedColor: '#1d1d1f',
      optionActiveBg: 'rgba(15, 23, 42, 0.035)',
      activeBorderColor: '#94a3b8',
      hoverBorderColor: '#cbd5e1',
    },
    Input: { activeBorderColor: '#94a3b8', hoverBorderColor: '#cbd5e1' },
    InputNumber: { activeBorderColor: '#94a3b8', hoverBorderColor: '#cbd5e1' },
    DatePicker: { activeBorderColor: '#94a3b8', hoverBorderColor: '#cbd5e1' },
    Table: {
      rowSelectedBg: 'rgba(37, 99, 235, 0.05)',
      rowSelectedHoverBg: 'rgba(37, 99, 235, 0.08)',
      headerBg: '#fafafc',
      headerColor: '#475569',
      borderColor: 'rgba(15, 23, 42, 0.05)',
      rowHoverBg: 'rgba(15, 23, 42, 0.03)',
    },
    /** Nút kiểu Apple: phẳng, không viền, không bóng. Nút chính xanh đặc (buttons-soft.css), nút phụ xám nhạt. */
    Button: {
      fontWeight: 500,
      borderRadius: 10,
      borderRadiusSM: 8,
      borderRadiusLG: 12,
      paddingInline: 16,
      primaryColor: '#ffffff',
      primaryShadow: 'none',
      defaultShadow: 'none',
      dangerShadow: 'none',
      defaultBg: 'rgba(118, 118, 128, 0.12)',
      defaultBorderColor: 'transparent',
      defaultColor: '#1d1d1f',
      defaultHoverBg: 'rgba(118, 118, 128, 0.18)',
      defaultHoverBorderColor: 'transparent',
      defaultHoverColor: '#1d1d1f',
      defaultActiveBg: 'rgba(118, 118, 128, 0.24)',
      defaultActiveBorderColor: 'transparent',
      defaultActiveColor: '#1d1d1f',
    },
    Tabs: {
      itemColor: '#64748b',
      itemHoverColor: '#0f172a',
      itemSelectedColor: '#0f172a',
      itemActiveColor: '#0f172a',
      inkBarColor: 'transparent',
    },
    Segmented: {
      itemSelectedBg: '#ffffff',
      itemSelectedColor: '#0f172a',
      itemColor: '#64748b',
      itemHoverColor: '#0f172a',
      trackBg: 'rgba(15, 23, 42, 0.06)',
    },
    Modal: {
      borderRadiusLG: 24,
    },
    Layout: {
      bodyBg: 'transparent',
      headerBg: 'transparent',
      siderBg: 'transparent',
    },
  },
}
