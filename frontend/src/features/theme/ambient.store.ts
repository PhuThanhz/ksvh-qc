import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { DEFAULT_PRESET_ID } from './ambient.presets'
import type { AmbientState } from './ambient.types'

export const useAmbientStore = create<AmbientState>()(
  persist(
    (set) => ({
      currentThemeId: DEFAULT_PRESET_ID,
      customImageUrl: '',
      setTheme: (id: string) => set({ currentThemeId: id }),
      setCustomImageUrl: (url: string) => set({ customImageUrl: url, currentThemeId: 'custom' }),
    }),
    {
      // Tăng số phiên bản khi đổi nền mặc định để mọi máy nhận nền mới (bỏ lựa chọn cũ đã lưu).
      name: 'ksvh-ambient-theme-v7',
    },
  ),
)
