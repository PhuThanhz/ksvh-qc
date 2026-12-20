import { Empty, Image, Space, Tag } from 'antd'
import { useState } from 'react'
import { Link } from 'react-router'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { ViewTabs } from '@/components/layout/ViewTabs'
import { ROUTES } from '@/constants/routes'
import { FINDING_STATUS_META, ITEM_RESULT_META } from '@/features/inspections/constants/status'
import type { FindingStatus } from '@/features/inspections/finding.types'
import type { InspectionItemResponse, ItemResult } from '@/features/inspections/inspection.types'
import { PERMISSIONS, ProtectedAction } from '@/permissions'
import { isVideoUrl, parseMediaUrls, toMediaUrl } from '@/utils/media-url'

const FILTERS: { key: 'ALL' | ItemResult; label: string }[] = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'FAIL', label: 'Không đạt' },
  { key: 'PASS', label: 'Đạt' },
  { key: 'NA', label: 'Không áp dụng' },
  { key: 'UNRATED', label: 'Chưa chấm' },
]

function Evidence({ urls }: { urls?: string | null }) {
  const media = parseMediaUrls(urls)
  if (media.length === 0) return null
  return (
    <Image.PreviewGroup>
      <Space size={8} wrap style={{ marginTop: 8 }}>
        {media.map((url, i) =>
          isVideoUrl(url) ? (
            <video key={url} src={toMediaUrl(url)} controls className="criteria-media" />
          ) : (
            <Image key={url} src={toMediaUrl(url)} alt={`Bằng chứng ${i + 1}`} loading="lazy" width={64} height={64} className="criteria-media" />
          ),
        )}
      </Space>
    </Image.PreviewGroup>
  )
}

/** Vi phạm đã xử lý tới đâu, kèm link mở hồ sơ khắc phục. */
function FindingProgress({ item }: { item: InspectionItemResponse }) {
  if (!item.findingId || !item.findingStatus) return null
  return (
    <>
      <StatusBadge status={item.findingStatus as FindingStatus} meta={FINDING_STATUS_META} />
      <ProtectedAction access={{ anyOf: [PERMISSIONS.FINDING.RESPOND, PERMISSIONS.FINDING.VERIFY, PERMISSIONS.INSPECTION.READ_ALL] }}>
        <Link className="criteria-link" to={`${ROUTES.admin.findings}?finding=${item.findingId}`}>Xem hồ sơ lỗi</Link>
      </ProtectedAction>
    </>
  )
}

/** Kết quả chấm từng tiêu chí; mở ra là thấy ngay các tiêu chí Không đạt (nếu có). */
export function InspectionCriteriaResults({ items }: { items: InspectionItemResponse[] }) {
  const count = (key: 'ALL' | ItemResult) => (key === 'ALL' ? items.length : items.filter((i) => i.result === key).length)
  const [filter, setFilter] = useState<'ALL' | ItemResult>(() => (count('FAIL') > 0 ? 'FAIL' : 'ALL'))
  const shown = filter === 'ALL' ? items : items.filter((i) => i.result === filter)
  return (
    <div className="criteria-results">
      <ViewTabs
        activeKey={filter}
        onChange={(k) => setFilter(k as 'ALL' | ItemResult)}
        items={FILTERS.filter((f) => count(f.key) > 0).map((f) => ({ key: f.key, label: `${f.label} (${count(f.key)})` }))}
      />
      {shown.length === 0 ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Phiếu chưa có tiêu chí nào" />
      ) : (
        <ul className="record-rows">
          {shown.map((r) => (
            <li key={r.id}>
              <div className="record-rows__main">
                <div className="record-rows__name">{r.criterionName}</div>
                <div className="plan-cell-sub">{[r.criterionCode, r.groupName, `Mức ảnh hưởng ${r.baseImpact}`].filter(Boolean).join(' · ')}</div>
                {r.comment && <div className="record-rows__who">{r.comment}</div>}
                <Evidence urls={r.evidenceUrls} />
              </div>
              <div className="record-rows__side">
                <Tag color={ITEM_RESULT_META[r.result].color} style={{ margin: 0 }}>{ITEM_RESULT_META[r.result].label}</Tag>
                <FindingProgress item={r} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
