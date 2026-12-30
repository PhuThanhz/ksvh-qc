const AVATAR_SIZE_PX = 512
const AVATAR_QUALITY = 0.86

/** Cắt vuông ở giữa, thu về 512px và nén JPEG. Canvas vẽ lại ảnh nên vị trí chụp (GPS) trong tệp gốc không bị gửi đi. */
export async function toAvatarBlob(file: File): Promise<Blob> {
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new Error('Không đọc được ảnh này, vui lòng chọn ảnh JPEG, PNG hoặc WEBP')
  }
  const side = Math.min(bitmap.width, bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = AVATAR_SIZE_PX
  canvas.height = AVATAR_SIZE_PX
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Trình duyệt không xử lý được ảnh')
  ctx.fillStyle = '#ffffff' // ảnh PNG nền trong suốt
  ctx.fillRect(0, 0, AVATAR_SIZE_PX, AVATAR_SIZE_PX)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, AVATAR_SIZE_PX, AVATAR_SIZE_PX)
  bitmap.close()
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Không nén được ảnh'))), 'image/jpeg', AVATAR_QUALITY),
  )
}
