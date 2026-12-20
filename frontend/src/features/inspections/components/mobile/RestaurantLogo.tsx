interface BrandLogo {
  pattern: RegExp
  src: string
  fullBleed?: boolean
}

const BRAND_LOGOS: readonly BrandLogo[] = [
  { pattern: /chiyoda/i, src: '/brands/chiyoda-sushi.png' },
  { pattern: /marukame/i, src: '/brands/marukame-udon.jpg', fullBleed: true },
]

const MONOGRAM_TONES = ['blue', 'orange', 'green', 'purple', 'pink', 'teal'] as const

function getMonogram(name?: string): string {
  if (!name) return 'QC'
  const [first, second] = name.trim().split(/\s+/)
  if (first && second) return `${first[0] ?? ''}${second[0] ?? ''}`.toUpperCase()
  return name.slice(0, 2).toUpperCase()
}

/** Cùng thương hiệu (từ đầu tiên của tên) luôn ra cùng một màu. */
function getTone(name?: string): string {
  const brand = name?.trim().split(/\s+/)[0] ?? ''
  const sum = [...brand].reduce((total, char) => total + char.charCodeAt(0), 0)
  return MONOGRAM_TONES[sum % MONOGRAM_TONES.length] ?? 'blue'
}

/** Logo thương hiệu nhà hàng; chưa có ảnh logo thì hiện chữ cái đầu trên nền màu nhạt. */
export function RestaurantLogo({ name }: { name?: string }) {
  const logo = name ? BRAND_LOGOS.find((b) => b.pattern.test(name)) : undefined
  const variant = logo
    ? `ios-place__logo--image ${logo.fullBleed ? 'ios-place__logo--bleed' : ''}`
    : `ios-place__logo--${getTone(name)}`

  return (
    <div className={`ios-place__logo ${variant}`} aria-hidden="true">
      {logo ? <img src={logo.src} alt="" /> : getMonogram(name)}
    </div>
  )
}
