import { RightOutlined } from '@ant-design/icons'

export interface QcCardAction {
  label: string
  onClick: () => void
  /** Việc phụ: viên xám. Mặc định là viên xanh đặc. */
  secondary?: boolean
  disabled?: boolean
}

interface Props {
  openLabel?: string
  onOpen?: () => void
  /** Tên đối tượng của thẻ, đọc kèm nhãn nút cho trình đọc màn hình. */
  subject: string
  actions?: readonly QcCardAction[]
}

/** Chân thẻ /qc: chữ mở chi tiết bên trái, các viên thao tác nhỏ bên phải. */
export function QcCardFooter({ openLabel = 'Chi tiết', onOpen, subject, actions = [] }: Props) {
  return (
    <div className="qc-card__foot qc-card__foot--split">
      {onOpen && (
        <button type="button" className="qc-card__foot-link" onClick={onOpen} aria-label={`${openLabel} ${subject}`}>
          {openLabel} <RightOutlined aria-hidden="true" />
        </button>
      )}
      {actions.length > 0 && (
        <div className="qc-card__pills">
          {actions.map(({ label, onClick, secondary, disabled }) => (
            <button key={label} type="button" className={secondary ? 'qc-card__pill qc-card__pill--gray' : 'qc-card__pill'}
              onClick={onClick} disabled={disabled} aria-label={`${label} ${subject}`}>
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
