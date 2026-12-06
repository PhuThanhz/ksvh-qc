import { CheckOutlined, ChromeOutlined, MoreOutlined, PlusSquareOutlined, ReloadOutlined, UploadOutlined } from '@ant-design/icons'
import { CenterPopup, Popup } from 'antd-mobile'
import type { ReactNode } from 'react'
import { useIsMobile } from '@/hooks/useIsMobile'
import { usePwa } from '@/hooks/usePwa'
import { PwaIosTip } from './PwaIosTip'
import { closeInstallGuide, reloadForUpdate, type PwaPlatform } from '@/lib/pwa/pwa'

interface Step {
  icon: ReactNode
  text: ReactNode
}

interface Guide {
  sub: string
  steps: Step[]
  note?: ReactNode
}

type GuidePlatform = Exclude<PwaPlatform, 'ios-safari' | 'ios-other'>

/** Nơi không có hộp thoại cài tự động: mỗi nơi chỉ các bước của nơi đó. iPhone/iPad dùng bong bóng PwaIosTip. */
const GUIDES: Record<GuidePlatform, Guide> = {
  'mac-safari': {
    sub: 'Thêm vào Dock để mở như ứng dụng riêng',
    steps: [
      { icon: <UploadOutlined />, text: <>Trên thanh menu, chọn <b>Tệp</b> → <b>Thêm vào Dock</b> (hoặc nút Chia sẻ)</> },
      { icon: <CheckOutlined />, text: <>Bấm <b>Thêm</b> – KSVH QC nằm trong Dock và Launchpad</> },
    ],
    note: 'Cần macOS Sonoma trở lên. Máy cũ hơn hãy mở bằng Chrome hoặc Edge.',
  },
  'in-app': {
    sub: 'Đang mở trong Zalo/Facebook nên không cài được',
    steps: [
      { icon: <MoreOutlined />, text: <>Bấm nút <b>⋯</b> ở góc trên</> },
      { icon: <ChromeOutlined />, text: <>Chọn <b>Mở bằng trình duyệt</b> (Safari/Chrome) rồi bấm cài lại</> },
    ],
  },
  firefox: {
    sub: 'Firefox chưa hỗ trợ cài ứng dụng web',
    steps: [
      { icon: <ChromeOutlined />, text: <>Mở trang này bằng <b>Chrome</b> hoặc <b>Edge</b></> },
      { icon: <PlusSquareOutlined />, text: <>Bấm lại <b>Cài ứng dụng lên máy</b> – sẽ cài bằng 1 lần bấm</> },
    ],
  },
  chromium: {
    sub: 'Trình duyệt chưa sẵn sàng cài tự động, làm thủ công như sau',
    steps: [
      { icon: <PlusSquareOutlined />, text: <>Bấm biểu tượng <b>Cài đặt</b> ở cuối thanh địa chỉ, hoặc menu <b>⋮</b> → <b>Cài đặt ứng dụng / Thêm vào MH chính</b></> },
      { icon: <CheckOutlined />, text: <>Bấm <b>Cài đặt</b> – có biểu tượng trên màn hình/desktop</> },
    ],
    note: 'Nếu không thấy mục cài, có thể máy đã cài rồi: tìm KSVH QC trong danh sách ứng dụng.',
  },
}

/** Bảng hướng dẫn cài app (PWA) + thanh báo phiên bản mới. Đặt một lần trong shell /qc. */
export function PwaPrompts() {
  const { guideOpen, platform, updateAvailable } = usePwa()
  const isMobile = useIsMobile()
  const isIosPlatform = platform === 'ios-safari' || platform === 'ios-other'
  const guide = GUIDES[isIosPlatform ? 'chromium' : platform]

  const content = (
    <div className="pwa-guide">
      <div className="pwa-guide__head">
        <img src="/apple-touch-icon.png" alt="" className="pwa-guide__icon" />
        <div>
          <div className="pwa-guide__title">Cài KSVH QC lên máy</div>
          <div className="pwa-guide__sub">{guide.sub}</div>
        </div>
      </div>

      <ol className="pwa-guide__steps">
        {guide.steps.map((step, i) => (
          <li key={i} className="pwa-guide__step">
            <span className="pwa-guide__step-icon">{step.icon}</span>
            <span>{step.text}</span>
          </li>
        ))}
      </ol>

      {guide.note && <div className="pwa-guide__note">{guide.note}</div>}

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
        <Popup visible={guideOpen} onMaskClick={closeInstallGuide} onClose={closeInstallGuide} bodyClassName="pwa-guide-sheet" showCloseButton>
          {content}
        </Popup>
      ) : (
        <CenterPopup visible={guideOpen} onMaskClick={closeInstallGuide} onClose={closeInstallGuide} bodyClassName="pwa-guide-dialog" showCloseButton>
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
