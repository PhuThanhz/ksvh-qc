import { useEffect, useState } from 'react'
import { useIsMobile } from '@/hooks/useIsMobile'
import { cleanDisplayName, dayPartOf, greetingOf, type DayPart } from '@/utils/greeting'

const DATE_FORMATTER = new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' })
const REFRESH_MS = 60_000
const SUN_RAYS = [0, 45, 90, 135, 180, 225, 270, 315]
const SUN_COLOR: Record<Exclude<DayPart, 'evening'>, string> = { morning: '#ffc93c', noon: '#ffb020', afternoon: '#ff9a56' }

/** Khuôn mặt cười nhỏ: mặt trời ban ngày, mặt trăng buổi tối. */
function DayFace({ part }: { part: DayPart }) {
  const night = part === 'evening'
  const fill = night ? '#8f9bff' : SUN_COLOR[part]
  const ink = night ? '#232a6b' : '#6b3d00'
  return (
    <svg viewBox="0 0 40 40" className="topbar-greeting__face" aria-hidden="true">
      {!night &&
        SUN_RAYS.map((deg) => (
          <rect key={deg} x="18.4" y="1.5" width="3.2" height="6" rx="1.6" fill={fill} transform={`rotate(${deg} 20 20)`} />
        ))}
      <circle cx="20" cy="20" r={night ? 14 : 11} fill={fill} />
      {night && <path d="M29 6l1.2 2.8L33 10l-2.8 1.2L29 14l-1.2-2.8L25 10l2.8-1.2z" fill="#ffe08a" />}
      <path d="M14.2 18.6q1.6-2 3.2 0M22.6 18.6q1.6-2 3.2 0" fill="none" stroke={ink} strokeWidth="1.5" strokeLinecap="round" />
      <path d="M16.8 22.4q3.2 3.6 6.4 0" fill="none" stroke={ink} strokeWidth="1.6" strokeLinecap="round" />
      <ellipse cx="13.4" cy="22" rx="1.8" ry="1.2" fill="#ff7d7d" opacity="0.6" />
      <ellipse cx="26.6" cy="22" rx="1.8" ry="1.2" fill="#ff7d7d" opacity="0.6" />
    </svg>
  )
}

/** Lời chào theo buổi kèm tên người đăng nhập và ngày hôm nay. Điện thoại chỉ hiện tên gọi cho vừa chỗ. */
export function TopbarGreeting({ fullName }: { fullName?: string }) {
  const isMobile = useIsMobile()
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), REFRESH_MS)
    return () => window.clearInterval(id)
  }, [])

  const part = dayPartOf(now.getHours())
  const name = cleanDisplayName(fullName)
  return (
    <div className="topbar-greeting">
      <DayFace part={part} />
      <div className="topbar-greeting__text">
        <span className="topbar-greeting__hello">
          {greetingOf(part)}, {isMobile ? name.split(/\s+/).at(-1) : name}
        </span>
        <span className="topbar-greeting__date">{DATE_FORMATTER.format(now)}</span>
      </div>
    </div>
  )
}
