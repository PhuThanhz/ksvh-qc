import { Button } from 'antd-mobile'
import type { GeoFix, GeoStatus } from '@/hooks/useGeolocation'

interface Props {
  isRemote: boolean
  geoFix: GeoFix | null
  geoStatus: GeoStatus
  isPending: boolean
  onCheckin: () => void
}

/** Thẻ bắt đầu kiểm tra: mô tả ngắn, dòng vị trí GPS và nút chính kiểu iOS. */
export function ExecutionCheckinCard({ isRemote, geoFix, geoStatus, isPending, onCheckin }: Props) {
  const geoFailed = geoStatus === 'denied' || geoStatus === 'unavailable' || geoStatus === 'insecure'

  return (
    <div className="ios-card" style={{ padding: 16 }}>
      <div style={{ fontSize: 17, fontWeight: 600, letterSpacing: -0.2 }}>Bắt đầu kiểm tra</div>
      <div style={{ marginTop: 4, fontSize: 15, lineHeight: 1.4, color: 'var(--ios-label-2)' }}>
        {isRemote
          ? 'Phiếu kiểm tra từ xa: bấm Bắt đầu để mở bảng chấm.'
          : 'Hệ thống ghi nhận vị trí của bạn khi bắt đầu (không bắt buộc có GPS).'}
      </div>
      {!isRemote && (
        <div
          style={{
            marginTop: 12,
            padding: '10px 12px',
            borderRadius: 10,
            background: 'var(--ios-fill-2)',
            fontSize: 13,
            lineHeight: 1.45,
          }}
        >
          {geoFix ? (
            <>
              <div style={{ color: 'var(--ios-green)', fontWeight: 600 }}>● Đã lấy vị trí · sai số ±{Math.round(geoFix.accuracy)} m</div>
              <div style={{ color: 'var(--ios-label-2)' }}>
                {geoFix.lat.toFixed(6)}, {geoFix.lng.toFixed(6)}
              </div>
            </>
          ) : (
            <div style={{ color: geoFailed ? 'var(--ios-orange)' : 'var(--ios-label-2)' }}>
              {geoFailed
                ? 'Không lấy được vị trí – vẫn có thể bắt đầu, phiếu sẽ ghi "chưa xác minh vị trí".'
                : 'Đang lấy vị trí…'}
            </div>
          )}
        </div>
      )}
      <Button block className="qc-btn qc-btn--filled" style={{ marginTop: 16 }} loading={isPending} onClick={onCheckin}>
        Bắt đầu kiểm tra
      </Button>
    </div>
  )
}
