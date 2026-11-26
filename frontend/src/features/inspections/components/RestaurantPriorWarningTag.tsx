import { AlertOutlined } from '@ant-design/icons'
import { Popover } from 'antd'
import dayjs from 'dayjs'
import { RiskLevelTag } from '@/components/data-display/RiskLevelTag'
import { FINDING_STATUS_META } from '@/features/inspections/constants/status'
import type { FindingStatus } from '@/features/inspections/finding.types'
import { useRestaurantPlanWarning } from '@/features/inspections/hooks/useVerificationAndSurprise'

interface Props {
  restaurantId?: number
  beforeDate?: string
  count?: number
}

interface PriorItem {
  risk?: string
  criterion: string
  status?: string
  deadline?: dayjs.Dayjs
}

/**
 * Server trả mỗi lỗi dạng chuỗi "[M1] Tên tiêu chí (REMEDIATING) - Hạn: 2026-11-25".
 * Tách ra để hiển thị gọn; chuỗi không đúng mẫu thì giữ nguyên làm tên.
 */
const PATTERN = /^\[(\w+)\]\s+(.+?)\s+\((\w+)\)\s+-\s+Hạn:\s+(\S+)$/
function parseDetail(raw: string): PriorItem {
  const m = PATTERN.exec(raw.trim())
  if (!m) return { criterion: raw }
  const deadline = m[4] && m[4] !== 'null' ? dayjs(m[4]) : undefined
  return { risk: m[1], criterion: m[2] ?? raw, status: m[3], deadline: deadline?.isValid() ? deadline : undefined }
}

function DeadlineText({ deadline }: { deadline?: dayjs.Dayjs }) {
  if (!deadline) return <span>Chưa có hạn</span>
  const late = dayjs().startOf('day').diff(deadline, 'day')
  return (
    <span className={late > 0 ? 'prior-warn__late' : undefined}>
      Hạn {deadline.format('DD/MM/YYYY')}
      {late > 0 && ` · quá hạn ${late} ngày`}
    </span>
  )
}

/** Thẻ "N lỗi tồn đọng" trên dòng nhà hàng; rê chuột xem danh sách lỗi chưa khắc phục xong từ kỳ trước. */
export function RestaurantPriorWarningTag({ restaurantId, beforeDate, count }: Props) {
  const shouldFetch = Boolean(restaurantId && (count === undefined || count > 0))
  const { data: warning } = useRestaurantPlanWarning(shouldFetch ? restaurantId : undefined, beforeDate)

  const unresolvedCount = count ?? warning?.totalUnresolvedCount ?? 0
  if (unresolvedCount <= 0) return null
  const items = (warning?.warningDetails ?? []).map(parseDetail)

  const content = (
    <div className="prior-warn">
      <div className="prior-warn__head">
        <AlertOutlined />
        <div>
          <strong>{unresolvedCount} lỗi chưa khắc phục xong</strong>
          <small>Phát sinh trước kỳ kế hoạch – nên kiểm tra lại khi chấm.</small>
        </div>
      </div>
      {items.length > 0 ? (
        <ul className="prior-warn__list">
          {items.map((it, i) => (
            <li key={i}>
              {it.risk && <RiskLevelTag code={it.risk} />}
              <div className="prior-warn__body">
                <span className="prior-warn__name">{it.criterion}</span>
                <span className="prior-warn__meta">
                  {it.status && <span>{FINDING_STATUS_META[it.status as FindingStatus]?.label ?? it.status}</span>}
                  <DeadlineText deadline={it.deadline} />
                </span>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="prior-warn__empty">Có {unresolvedCount} lỗi vi phạm chưa đóng / chưa nghiệm thu.</p>
      )}
    </div>
  )

  return (
    <Popover content={content} trigger="hover" placement="rightTop" arrow={false} styles={{ container: { padding: 0, overflow: 'hidden' } }}>
      <span className="prior-warn-tag">
        <AlertOutlined /> {unresolvedCount} lỗi tồn đọng
      </span>
    </Popover>
  )
}
