import type { ReactNode } from 'react'

const BACKGROUNDS = ['#bcd6f5', '#cfe6cf', '#f6d9bd', '#ddd0f3', '#f5cfd6', '#bfe3e3', '#f3e3ae', '#d3dae6']
const SHIRTS = ['#2f5fa8', '#3f7d5a', '#b5602a', '#6b55b0', '#a8465a', '#2d7f86', '#3d4658', '#8a6a1f']
const HAIRS = ['#1f1a1a', '#2d2220', '#3a2a24', '#4a3328']
const SKINS = ['#f6d3b5', '#f0c5a2', '#e6b48d', '#d9a27a']

/** Kiểu tóc ngắn trung tính: hệ thống không biết giới tính nên không đoán theo tên. */
const HAIR_SHAPES: ReactNode[] = [
  <path key="hair-1" d="M19.8 30C17.4 16.5 24 11 32 11s14.6 5.5 12.2 19c-.8-4.200-2-7-4.200-8.800-5 1.800-11 1.800-16 0-2.200 1.800-3.400 4.600-4.200 8.800Z" />,
  <path key="hair-2" d="M19.8 30C17.200 17 24 10.500 33 10.500c9 0 13.800 6.500 11.200 19.500-.6-4-1.700-6.800-3.700-9-5.500.6-11-1-14.200-4.200-.6 4-4.700 7-6.500 13.700Z" />,
  <path key="hair-3" d="M19.800 29C17 20 20.500 14.500 25 14c2-5 12.500-6 16-1 4.500 2.500 5.200 9 3.200 16-.5-4-1.700-6.500-4-8.300-5.200 1.400-11.200 1.200-16.400 0-2.300 1.800-3.500 4.300-4 8.300Z" />,
  <g key="hair-4">
    <circle cx="22" cy="21" r="5" /><circle cx="26.500" cy="15.500" r="5.500" /><circle cx="33" cy="13.800" r="5.600" />
    <circle cx="39" cy="16.200" r="5.300" /><circle cx="42.500" cy="21.500" r="4.600" /><path d="M22 22h20l-2-6H25Z" />
  </g>,
  <path key="hair-5" d="M19.300 34C15.500 18 22.500 10.800 32 10.800S48.500 18 44.700 34c-1.700-1.600-2.300-4.500-2.700-8.500-3.500-.6-6.500-2.300-8.300-4.700-2.300 2.800-6.600 4.500-11.700 4.700-.4 4-1 6.900-2.700 8.500Z" />,
]

const MOUTHS: ReactNode[] = [
  <path key="mouth-1" d="M27.500 35.500c1.200 2.200 2.700 3.200 4.500 3.200s3.300-1 4.500-3.200" fill="none" stroke="#7a3b2e" strokeWidth="1.500" strokeLinecap="round" />,
  <path key="mouth-2" d="M27.200 35h9.600c-.4 3-2.300 4.600-4.800 4.600S27.600 38 27.200 35Z" fill="#8a3a33" />,
  <path key="mouth-3" d="M28.500 36.300c2.200 1.500 4.800 1.500 7 0" fill="none" stroke="#7a3b2e" strokeWidth="1.500" strokeLinecap="round" />,
]

/** Số ổn định từ tên (FNV-1a): cùng một người luôn ra cùng một hình ở mọi trang, mọi máy. */
function seedOf(name: string): number {
  let h = 0x811c9dc5
  for (const ch of name.replace(/\(.*?\)/g, '').trim().toLowerCase().normalize('NFC')) {
    h = Math.imul(h ^ ch.codePointAt(0)!, 0x01000193)
  }
  h ^= h >>> 15
  return Math.imul(h, 0x2c1b3c6d) >>> 0
}

/** Chọn nền, áo, tóc, da, nét cười và kính từ tên. */
function lookOf(name: string) {
  let seed = seedOf(name)
  const pick = <T,>(list: readonly T[]): T => {
    const item = list[seed % list.length]!
    seed = Math.floor(seed / list.length)
    return item
  }
  return {
    background: pick(BACKGROUNDS),
    shirt: pick(SHIRTS),
    hairShape: pick(HAIR_SHAPES),
    hair: pick(HAIRS),
    skin: pick(SKINS),
    mouth: pick(MOUTHS),
    glasses: pick([true, false, false, false]),
  }
}

/** Hình người vẽ sẵn cho tài khoản chưa có ảnh đại diện. */
export function PersonIllustration({ name }: { name: string }) {
  const { background, shirt, hairShape, hair, skin, mouth, glasses } = lookOf(name)

  return (
    <svg viewBox="0 0 64 64" focusable="false">
      <rect width="64" height="64" fill={background} />
      <path d="M8 66c0-12.500 9-18.500 24-18.500S56 53.500 56 66Z" fill={shirt} />
      <path d="M26.500 39h11v9c0 3-2.500 5.500-5.500 5.500s-5.500-2.500-5.500-5.500Z" fill={skin} />
      <path d="M26.500 41c3 3.200 8 3.200 11 0v3.200c-3.200 2.600-7.800 2.600-11 0Z" fill="#000" opacity=".1" />
      <path d="m25.300 47.700 6.700 6.600 6.700-6.600 2.300 1.200-4.800 8.600-4.200-3.300-4.200 3.300-4.800-8.600Z" fill="#fff" opacity=".9" />
      <circle cx="20.800" cy="31" r="2.700" fill={skin} />
      <circle cx="43.200" cy="31" r="2.700" fill={skin} />
      <path d="M20.800 27c0-7 4.700-12 11.200-12s11.200 5 11.200 12c0 9-5 15.500-11.200 15.500S20.800 36 20.800 27Z" fill={skin} />
      <g fill={hair}>{hairShape}</g>
      <g fill="none" stroke={hair} strokeWidth="1.300" strokeLinecap="round">
        <path d="M25.300 26.600c1-.8 2.400-.9 3.500-.3M35.200 26.300c1.100-.6 2.500-.5 3.500.3" />
      </g>
      <circle cx="27.300" cy="30" r="1.500" fill="#2a2320" />
      <circle cx="36.700" cy="30" r="1.500" fill="#2a2320" />
      <g fill="#e8806a" opacity=".3"><circle cx="24.800" cy="34" r="2" /><circle cx="39.200" cy="34" r="2" /></g>
      {mouth}
      {glasses && (
        <g fill="none" stroke="#39404f" strokeWidth="1.200">
          <circle cx="27.300" cy="30" r="3.800" /><circle cx="36.700" cy="30" r="3.800" /><path d="M31.100 30h1.800" />
        </g>
      )}
    </svg>
  )
}
