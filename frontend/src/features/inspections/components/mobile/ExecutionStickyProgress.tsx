interface Props {
  ratedCount: number
  totalCriteria: number
  passCount: number
  failCount: number
  naCount: number
}

/** Dòng tiến độ nằm dưới thanh điều hướng: số đã chấm, chấm màu Đạt/Lỗi/N/A và vạch tiến độ mảnh. */
export function ExecutionStickyProgress({ ratedCount, totalCriteria, passCount, failCount, naCount }: Props) {
  if (totalCriteria === 0) return null
  const percent = Math.round((ratedCount / totalCriteria) * 100)
  const done = ratedCount === totalCriteria

  return (
    <div className="ios-progress">
      <div className="ios-progress__row">
        <span>
          Đã chấm <b>{ratedCount}/{totalCriteria}</b>
        </span>
        <span className="ios-progress__counts">
          <span className="ios-progress__count ios-progress__count--pass">{passCount} Đạt</span>
          <span className="ios-progress__count ios-progress__count--fail">{failCount} Lỗi</span>
          <span className="ios-progress__count ios-progress__count--na">{naCount} N/A</span>
        </span>
      </div>
      <div
        className="ios-progress__track"
        role="progressbar"
        aria-label="Tiến độ chấm"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <div className={`ios-progress__fill${done ? ' ios-progress__fill--done' : ''}`} style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}
