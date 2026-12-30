interface Props {
  ratedCount: number
  totalCriteria: number
}

/** Vạch tiến độ mảnh dưới thanh tiêu đề; con số đã ghi ở dòng phụ của tiêu đề. */
export function ExecutionStickyProgress({ ratedCount, totalCriteria }: Props) {
  if (totalCriteria === 0) return null
  const done = ratedCount === totalCriteria
  return (
    <div
      className="ios-progress__track"
      role="progressbar"
      aria-label="Tiến độ chấm"
      aria-valuemin={0}
      aria-valuemax={totalCriteria}
      aria-valuenow={ratedCount}
    >
      <div
        className={`ios-progress__fill${done ? ' ios-progress__fill--done' : ''}`}
        style={{ transform: `scaleX(${ratedCount / totalCriteria})` }}
      />
    </div>
  )
}
