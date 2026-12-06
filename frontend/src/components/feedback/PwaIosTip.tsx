import { CloseOutlined, PlusSquareOutlined, UploadOutlined } from '@ant-design/icons'
import { useIsMobile } from '@/hooks/useIsMobile'
import { closeInstallGuide } from '@/lib/pwa/pwa'

interface Props {
  /** Safari: nút Chia sẻ ở thanh dưới (iPhone) / góc trên phải (iPad). Chrome iOS: cuối thanh địa chỉ (trên). */
  browser: 'ios-safari' | 'ios-other'
}

/**
 * Bong bóng chỉ thẳng vào nút Chia sẻ của trình duyệt trên iPhone/iPad.
 * Apple không cho web tự cài, nên chỉ đường cho người dùng bấm 2 lần (Chia sẻ → Thêm vào MH chính).
 */
export function PwaIosTip({ browser }: Props) {
  const isPhone = useIsMobile()
  const pointDown = browser === 'ios-safari' && isPhone

  return (
    <div className="pwa-tip-layer" onClick={closeInstallGuide} role="presentation">
      <div
        className={`pwa-tip ${pointDown ? 'pwa-tip--bottom' : 'pwa-tip--top'}`}
        role="dialog"
        aria-label="Cài KSVH QC lên màn hình chính"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="pwa-tip__close" aria-label="Đóng" onClick={closeInstallGuide}>
          <CloseOutlined />
        </button>
        <img src="/apple-touch-icon.png" alt="" className="pwa-tip__icon" />
        <div className="pwa-tip__body">
          <div className="pwa-tip__title">Cài KSVH QC lên máy</div>
          <div className="pwa-tip__line">
            <span className="pwa-tip__num">1</span>
            Bấm
            <span className="pwa-tip__chip">
              <UploadOutlined />
            </span>
            {pointDown ? 'ở thanh dưới' : 'ở góc trên'}
          </div>
          <div className="pwa-tip__line">
            <span className="pwa-tip__num">2</span>
            Chọn
            <span className="pwa-tip__chip pwa-tip__chip--wide">
              <PlusSquareOutlined /> Thêm vào MH chính
            </span>
          </div>
          {pointDown && <div className="pwa-tip__hint">Không thấy nút? Bấm ⋯ trước</div>}
        </div>
        <span className="pwa-tip__arrow" aria-hidden="true" />
      </div>
    </div>
  )
}
