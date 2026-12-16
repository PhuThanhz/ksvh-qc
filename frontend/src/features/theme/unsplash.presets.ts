import type { AmbientCollection, AmbientPreset } from './ambient.types'

type WallpaperCollection = Exclude<AmbientCollection, 'all' | 'apple-aura' | 'classic'>

function appleUnsplash(
  id: string,
  name: string,
  photoId: string,
  collection: WallpaperCollection,
): AmbientPreset {
  const base = `https://images.unsplash.com/${photoId}?auto=format&fit=crop`
  return {
    id,
    name,
    category: 'wallpaper',
    collection,
    thumbnail: `${base}&w=320&q=65&fm=webp`,
    imageUrl: `${base}&w=1920&q=75&fm=webp`,
  }
}

export const UNSPLASH_WALLPAPERS: readonly AmbientPreset[] = [
  // 1. Apple 3D & Liquid Glass (macOS Big Sur / Ventura / Sequoia / iOS fluid aesthetic)
  appleUnsplash('unsplash-sequoia-flow', 'macOS Sequoia 3D Flow', 'photo-1618005182384-a83a8bd57fbe', 'apple-3d'),
  appleUnsplash('unsplash-pastel-horizon', 'macOS Sonoma Pastel', 'photo-1579546929518-9e396f3cc809', 'apple-3d'),
  appleUnsplash('unsplash-liquid-acrylic', 'Liquid Acrylic Studio', 'photo-1557672172-298e090bd0f1', 'apple-3d'),
  appleUnsplash('unsplash-pastel-waves', 'iOS Lụa Pastel 3D', 'photo-1635776062360-af423602aff3', 'apple-3d'),
  appleUnsplash('unsplash-3d-gradient', 'Gradient Kính 3D Tối giản', 'photo-1633547136812-6c4baeebbeda', 'apple-3d'),
  appleUnsplash('unsplash-silk-gradient', 'Sóng Lụa Chuyển Sắc', 'photo-1669295384050-a1d4357bd1d7', 'apple-3d'),
  appleUnsplash('unsplash-glass-prism', 'Khối Kính Phản Chiếu', 'photo-1673703154047-70b5a6e1431d', 'apple-3d'),
  appleUnsplash('unsplash-obsidian-wave', 'Sóng Đen Titan Huyền Ảo', 'photo-1695376426264-f5d00eff1761', 'apple-3d'),
  appleUnsplash('unsplash-neon-fluid', 'Làn Sóng Neon Monterey', 'photo-1550684848-fac1c5b4e853', 'apple-3d'),
  appleUnsplash('unsplash-studio-light', 'Studio Ánh Sáng Tối Giản', 'photo-1544194215-541c2d3561a4', 'apple-3d'),

  // 2. California & Công viên Quốc gia (macOS Big Sur / Yosemite / Sierra / Mojave / Catalina)
  appleUnsplash('unsplash-yosemite-valley', 'macOS Yosemite Phản Chiếu', 'photo-1506744038136-46273834b3fb', 'california'),
  appleUnsplash('unsplash-big-sur-coast', 'macOS Big Sur Bờ Biển', 'photo-1727905836956-7b00712568a0', 'california'),
  appleUnsplash('unsplash-mojave-dunes', 'macOS Mojave Cồn Cát', 'photo-1530194381009-673dc213e24f', 'california'),
  appleUnsplash('unsplash-alpine-sunset', 'macOS Sierra Đỉnh Tuyết', 'photo-1464822759023-fed622ff2c3b', 'california'),
  appleUnsplash('unsplash-lake-moraine', 'Hồ Ngọc Bích Rockies', 'photo-1503614472-8c93d56e92ce', 'california'),
  appleUnsplash('unsplash-misty-forest', 'Rừng Sequoia Nắng Sớm', 'photo-1448375240586-882707db888b', 'california'),
  appleUnsplash('unsplash-golden-gate', 'Cầu Cổng Vàng San Francisco', 'photo-1501594907352-04cda38ebc29', 'california'),
  appleUnsplash('unsplash-sahara-sunset', 'Hoàng Hôn Sa Mạc Vàng', 'photo-1509316975850-ff9c5deb0cd9', 'california'),
  appleUnsplash('unsplash-sunrise-peak', 'Bình Minh Trên Đỉnh Sierra', 'photo-1667596023211-3f6ea08afe07', 'california'),
  appleUnsplash('unsplash-misty-peaks', 'Sương Mù Dãy Núi California', 'photo-1788072706167-c9946567abf0', 'california'),

  // 3. Thiên nhiên Tinh tế & Kiến trúc Apple (Pro Display XDR / iMac / Apple Park aesthetic)
  appleUnsplash('unsplash-aurora-night', 'Cực Quang Bắc Cực XDR', 'photo-1531366936337-7c912a4589a7', 'nature-studio'),
  appleUnsplash('unsplash-starry-summit', 'Bầu Trời Sao Pro Display', 'photo-1519681393784-d120267933ba', 'nature-studio'),
  appleUnsplash('unsplash-ocean-swell', 'Sóng Biển Catalina', 'photo-1518837695005-2083093ee35b', 'nature-studio'),
  appleUnsplash('unsplash-tropical-shore', 'Bờ Biển Nhiệt Đới Sáng', 'photo-1507525428034-b723cf961d3e', 'nature-studio'),
  appleUnsplash('unsplash-fuji-sakura', 'Phú Sĩ & Hoa Anh Đào', 'photo-1493976040374-85c8e12f0c0e', 'nature-studio'),
  appleUnsplash('unsplash-kyoto-autumn', 'Rừng Thu Lá Đỏ Kyoto', 'photo-1476820865390-c52aeebb9891', 'nature-studio'),
  appleUnsplash('unsplash-manhattan-dusk', 'Kiến Trúc Kính Tối Giản', 'photo-1486406146926-c627a92ad1ab', 'nature-studio'),
  appleUnsplash('unsplash-pastel-clouds', 'Mây Hồng Hoàng Hôn Dịu', 'photo-1503327431567-3ab5e6e79140', 'nature-studio'),
  appleUnsplash('unsplash-minimal-dusk', 'Chân Trời Tối Giản', 'photo-1486568223644-d54160af33ff', 'nature-studio'),
  appleUnsplash('unsplash-diamond-beach', 'Băng Tuyết Diamond Beach', 'photo-1517411032315-54ef2cb783bb', 'nature-studio'),
]
