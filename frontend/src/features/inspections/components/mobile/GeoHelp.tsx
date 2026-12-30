/** Cách bật lại quyền vị trí theo đúng thiết bị đang dùng (iPad báo tên như máy Mac nhưng có cảm ứng). */
function stepsForDevice(): string[] {
  const ua = navigator.userAgent
  const ios = /iPhone|iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
  if (ios) {
    return [
      'Mở Cài đặt > Quyền riêng tư & Bảo mật > Dịch vụ định vị, bật lên.',
      'Chọn trình duyệt đang dùng, chọn "Khi dùng ứng dụng" và bật "Vị trí chính xác".',
      'Quay lại đây và bấm Thử lại.',
    ]
  }
  if (/Android/.test(ua)) {
    return ['Bật Vị trí của điện thoại.', 'Bấm biểu tượng bên trái thanh địa chỉ, mở Quyền và cho phép Vị trí.', 'Bấm Thử lại.']
  }
  const system = /Macintosh/.test(ua)
    ? 'Mở Cài đặt hệ thống > Quyền riêng tư & Bảo mật > Dịch vụ định vị và bật cho trình duyệt.'
    : 'Bật dịch vụ định vị trong cài đặt của máy.'
  return ['Bấm biểu tượng bên trái thanh địa chỉ và cho phép Vị trí.', system, 'Bấm Thử lại.']
}

export function GeoHelp() {
  return (
    <ol className="ios-checkin__help">
      {stepsForDevice().map((step) => <li key={step}>{step}</li>)}
    </ol>
  )
}
