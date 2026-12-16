import type { AmbientPreset } from './ambient.types'

/**
 * Bộ màu Mesh Gradient phong cách Apple (macOS Sequoia, Sonoma, Monterey, iOS Liquid Glass, VisionOS).
 * Phối nhiều lớp radial-gradient có chiều sâu giúp chữ trắng trên thanh kính mờ luôn nổi bật.
 */
export const APPLE_AURAS: readonly AmbientPreset[] = [
  {
    id: 'apple-sequoia-bloom',
    name: 'macOS Sequoia Bloom',
    category: 'aura',
    collection: 'apple-aura',
    thumbnail: '',
    gradient: `
      radial-gradient(at 15% 15%, rgba(56, 189, 248, 0.55) 0px, transparent 50%),
      radial-gradient(at 85% 20%, rgba(168, 85, 247, 0.55) 0px, transparent 52%),
      radial-gradient(at 75% 82%, rgba(251, 113, 133, 0.45) 0px, transparent 48%),
      radial-gradient(at 20% 85%, rgba(37, 99, 235, 0.6) 0px, transparent 55%),
      linear-gradient(135deg, #0b1437 0%, #16235e 45%, #1e1b4b 100%)
    `,
  },
  {
    id: 'apple-sonoma-twilight',
    name: 'macOS Sonoma Hoàng hôn',
    category: 'aura',
    collection: 'apple-aura',
    thumbnail: '',
    gradient: `
      radial-gradient(at 12% 24%, rgba(251, 146, 60, 0.45) 0px, transparent 46%),
      radial-gradient(at 82% 18%, rgba(236, 72, 153, 0.48) 0px, transparent 50%),
      radial-gradient(at 52% 62%, rgba(45, 212, 191, 0.35) 0px, transparent 54%),
      radial-gradient(at 18% 88%, rgba(79, 70, 229, 0.6) 0px, transparent 55%),
      linear-gradient(140deg, #17123b 0%, #241b52 50%, #0f2942 100%)
    `,
  },
  {
    id: 'apple-liquid-glass',
    name: 'iOS Liquid Glass',
    category: 'aura',
    collection: 'apple-aura',
    thumbnail: '',
    gradient: `
      radial-gradient(at 22% 18%, rgba(125, 211, 252, 0.6) 0px, transparent 48%),
      radial-gradient(at 80% 28%, rgba(129, 140, 248, 0.55) 0px, transparent 50%),
      radial-gradient(at 65% 80%, rgba(52, 211, 153, 0.42) 0px, transparent 50%),
      radial-gradient(at 15% 78%, rgba(59, 130, 246, 0.55) 0px, transparent 52%),
      linear-gradient(135deg, #0c1f3d 0%, #133663 50%, #172554 100%)
    `,
  },
  {
    id: 'apple-monterey-silk',
    name: 'macOS Monterey Tím lụa',
    category: 'aura',
    collection: 'apple-aura',
    thumbnail: '',
    gradient: `
      radial-gradient(at 78% 22%, rgba(244, 114, 182, 0.55) 0px, transparent 48%),
      radial-gradient(at 22% 28%, rgba(139, 92, 246, 0.6) 0px, transparent 52%),
      radial-gradient(at 60% 82%, rgba(56, 189, 248, 0.42) 0px, transparent 50%),
      linear-gradient(145deg, #1a0b3b 0%, #2e1065 48%, #1e1b4b 100%)
    `,
  },
  {
    id: 'apple-vision-spatial',
    name: 'VisionOS Spatial Prism',
    category: 'aura',
    collection: 'apple-aura',
    thumbnail: '',
    gradient: `
      radial-gradient(at 85% 25%, rgba(45, 212, 191, 0.48) 0px, transparent 48%),
      radial-gradient(at 25% 18%, rgba(99, 102, 241, 0.52) 0px, transparent 50%),
      radial-gradient(at 72% 85%, rgba(244, 63, 94, 0.35) 0px, transparent 48%),
      radial-gradient(at 15% 82%, rgba(14, 165, 233, 0.45) 0px, transparent 50%),
      linear-gradient(135deg, #090d1f 0%, #111936 55%, #0c1b2e 100%)
    `,
  },
  {
    id: 'apple-tahoe-lagoon',
    name: 'macOS Tahoe Hồ ngọc',
    category: 'aura',
    collection: 'apple-aura',
    thumbnail: '',
    gradient: `
      radial-gradient(at 18% 22%, rgba(34, 211, 238, 0.52) 0px, transparent 48%),
      radial-gradient(at 84% 34%, rgba(59, 130, 246, 0.52) 0px, transparent 50%),
      radial-gradient(at 48% 84%, rgba(16, 185, 129, 0.44) 0px, transparent 52%),
      linear-gradient(135deg, #062134 0%, #0b3954 50%, #0e2a47 100%)
    `,
  },
  {
    id: 'apple-titanium-pro',
    name: 'iPhone Pro Titan Khói',
    category: 'aura',
    collection: 'apple-aura',
    thumbnail: '',
    gradient: `
      radial-gradient(at 25% 20%, rgba(148, 163, 184, 0.38) 0px, transparent 50%),
      radial-gradient(at 82% 26%, rgba(96, 165, 250, 0.28) 0px, transparent 48%),
      radial-gradient(at 60% 82%, rgba(100, 116, 139, 0.32) 0px, transparent 52%),
      linear-gradient(140deg, #0f172a 0%, #1e293b 52%, #090d16 100%)
    `,
  },
]
