import dayjs from 'dayjs'
import { dayPartOf, greetingOf } from '@/utils/greeting'

export function QcOverviewHero({ fullName, roleTitle }: { fullName: string; roleTitle: string }) {
  const now = dayjs()

  return (
    <section className="qc-hero">
      <div className="qc-hero__meta">
        <span className="qc-hero__chip">{roleTitle}</span>
        <span className="qc-hero__date">{now.format('dddd, DD/MM')}</span>
      </div>
      <div className="qc-hero__greeting">{greetingOf(dayPartOf(now.hour()))},</div>
      <h1 className="qc-hero__name">{fullName}</h1>
    </section>
  )
}
