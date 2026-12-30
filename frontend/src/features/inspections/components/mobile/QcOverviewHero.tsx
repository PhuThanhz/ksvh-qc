import dayjs from 'dayjs'
import { useEffect, useState } from 'react'
import { dayPartOf, greetingOf } from '@/utils/greeting'

interface Props {
  fullName: string
  roleTitle: string
  /** Nhà hàng phụ trách, hiện dưới tên. */
  place?: string
  /** Một câu ngắn về công việc trong ngày. */
  message?: string
}

/** Thẻ chào đầu trang chủ /qc, dùng chung mọi vai trò. Tự đổi buổi và ngày khi mở app qua đêm. */
export function QcOverviewHero({ fullName, roleTitle, place, message }: Props) {
  const [now, setNow] = useState(() => dayjs())
  useEffect(() => {
    const refresh = () => setNow(dayjs())
    const timer = window.setInterval(refresh, 60_000)
    window.addEventListener('focus', refresh)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', refresh)
    }
  }, [])

  return (
    <section className="qc-hero">
      <div className="qc-hero__meta">
        <span className="qc-hero__chip">{roleTitle}</span>
        <span className="qc-hero__date">{now.format('dddd, DD/MM')}</span>
      </div>
      <div className="qc-hero__greeting">{greetingOf(dayPartOf(now.hour()))},</div>
      <h1 className="qc-hero__name">{fullName}</h1>
      {place && <div className="qc-hero__place">{place}</div>}
      {message && <p className="qc-hero__message">{message}</p>}
    </section>
  )
}
