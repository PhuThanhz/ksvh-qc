import { AppLogo } from '@/components/layout/AppLogo'

/** Mã lỗi cỡ lớn. 403, 404 và 500 đều có số 0 ở giữa: số 0 đó là logo KSVH. */
export function ErrorCode({ code }: { code?: 403 | 404 | 500 }) {
  const [first, , last] = String(code ?? '')
  return (
    <div className="error-code" aria-hidden="true">
      {first && <span className="error-code__digit">{first}</span>}
      <span className="error-code__logo"><AppLogo size={100} style={{ width: '70%' }} /></span>
      {last && <span className="error-code__digit">{last}</span>}
    </div>
  )
}
