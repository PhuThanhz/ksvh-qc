import { ReloadOutlined } from '@ant-design/icons'
import { CenterPopup, Popup } from 'antd-mobile'
import type { ReactNode } from 'react'
import { useIsMobile } from '@/hooks/useIsMobile'
import { usePwa } from '@/hooks/usePwa'
import { PwaIosTip } from './PwaIosTip'
import { closeInstallGuide, reloadForUpdate, type PwaPlatform } from '@/lib/pwa/pwa'

interface Guide {
  sub: string
  steps: ReactNode[]
  note?: string
}

type GuidePlatform = Exclude<PwaPlatform, 'ios-safari' | 'ios-other'>

/** Nơi không có hộp thoại cài tự động: mỗi nơi chỉ các bước của nơi đó. iPhone/iPad dùng bong bóng PwaIosTip. */
const GUIDES: Record<GuidePlatform, Guide> = {
  'mac-safari': {
    sub: 'Mở từ Dock như một ứng dụng riêng.',
    steps: [<>Trên thanh menu, chọn <b>Tệp</b></>, <>Chọn <b>Thêm vào Dock</b></>, <>Bấm <b>Thêm</b></>],
    note: 'Cần macOS Sonoma trở lên. Máy cũ hơn hãy dùng Chrome hoặc Edge.',
  },
  'in-app': {
    sub: 'Zalo và Facebook không cho cài ứng dụng.',
    steps: [<>Bấm nút <b>⋯</b> ở góc trên</>, <>Chọn <b>Mở bằng trình duyệt</b></>, <>Bấm cài lại trong trình duyệt</>],
  },
  firefox: {
    sub: 'Firefox chưa hỗ trợ cài ứng dụng web.',
    steps: [<>Mở trang này bằng <b>Chrome</b> hoặc <b>Edge</b></>, <>Vào Tài khoản, bấm <b>Cài ứng dụng lên máy</b></>],
  },
  chromium: {
    sub: 'Mở nhanh từ màn hình chính, không cần vào trình duyệt.',
    steps: [<>Mở menu <b>⋮</b> của trình duyệt</>, <>Chọn <b>Cài đặt ứng dụng</b> hoặc <b>Thêm vào màn hình chính</b></>, <>Bấm <b>Cài đặt</b> để xác nhận</>],
    note: 'Không thấy mục này? Có thể máy đã cài KSVH QC rồi.',
  },
}

/** Chrome/Edge trên máy tính: nút cài nằm sẵn ở cuối thanh địa chỉ. */
const DESKTOP_CHROMIUM_GUIDE: Guide = {
  sub: 'Mở như một ứng dụng riêng, không cần vào trình duyệt.',
  steps: [<>Bấm <b>biểu tượng cài</b> ở cuối thanh địa chỉ</>, <>Bấm <b>Cài đặt</b> để xác nhận</>],
  note: 'Không thấy biểu tượng? Có thể máy đã cài KSVH QC rồi.',
}

/** Bảng hướng dẫn cài app (PWA) + thanh báo phiên bản mới. Đặt một lần trong shell /qc. */
export function PwaPrompts() {
  const { guideOpen, platform, updateAvailable } = usePwa()
  const isMobile = useIsMobile()
  const isIosPlatform = platform === 'ios-safari' || platform === 'ios-other'
  const guide = platform === 'chromium' && !/Android/i.test(navigator.userAgent)
    ? DESKTOP_CHROMIUM_GUIDE
    : GUIDES[isIosPlatform ? 'chromium' : platform]

  const content = (
    <div className="pwa-guide">
      <img src="/apple-touch-icon.png" alt="" className="pwa-guide__icon" />
      <h2 className="pwa-guide__title">Cài KSVH QC</h2>
      <p className="pwa-guide__sub">{guide.sub}</p>

      <ol className="pwa-guide__steps">
        {guide.steps.map((step, i) => (
          <li key={i} className="pwa-guide__step">
            <span className="pwa-guide__num" aria-hidden="true">{i + 1}</span>
            <span>{step}</span>
          </li>
        ))}
      </ol>
      {guide.note && <p className="pwa-guide__note">{guide.note}</p>}

      <button type="button" className="pwa-guide__done" onClick={closeInstallGuide}>
        Đã hiểu
      </button>
    </div>
  )

  return (
    <>
      {isIosPlatform ? (
        guideOpen && <PwaIosTip browser={platform} />
      ) : isMobile ? (
        <Popup visible={guideOpen} onMaskClick={closeInstallGuide} onClose={closeInstallGuide} bodyClassName="pwa-guide-sheet">
          {content}
        </Popup>
      ) : (
        <CenterPopup visible={guideOpen} onMaskClick={closeInstallGuide} onClose={closeInstallGuide} bodyClassName="pwa-guide-dialog">
          {content}
        </CenterPopup>
      )}

      {updateAvailable && (
        <div className="pwa-update" role="status">
          <span>Đã có phiên bản mới</span>
          <button type="button" onClick={reloadForUpdate}>
            <ReloadOutlined /> Tải lại
          </button>
        </div>
      )}
    </>
  )
}
