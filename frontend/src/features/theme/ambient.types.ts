export type AmbientCollection = 'all' | 'apple-aura' | 'apple-3d' | 'california' | 'nature-studio' | 'classic'

export interface AmbientPreset {
  id: string
  name: string
  category: 'wallpaper' | 'aura'
  collection?: Exclude<AmbientCollection, 'all'>
  thumbnail: string
  imageUrl?: string
  gradient?: string
}

export interface AmbientState {
  currentThemeId: string
  customImageUrl: string
  setTheme: (id: string) => void
  setCustomImageUrl: (url: string) => void
}
