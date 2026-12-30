import { CheckOutlined, SearchOutlined } from '@ant-design/icons'
import { Input } from 'antd'
import { useState } from 'react'
import { ReviewerRow } from '@/features/inspections/components/ReviewerRow'
import { reviewerRoleLabel } from '@/features/inspections/constants/reviewer'
import type { CandidateReviewerResponse } from '@/features/inspections/inspection.types'
import { foldSearchText, matchesSearch } from '@/utils/search-text'

/** Ít người hơn mức này thì nhìn là thấy hết, không cần ô tìm. */
const SEARCH_FROM = 7

interface Props {
  candidates: CandidateReviewerResponse[]
  loading: boolean
  /** Số người còn chọn thêm được. */
  max: number
  value: number[]
  onChange: (ids: number[]) => void
}

/** Chọn nhiều người thẩm định bằng cách chạm vào từng người; đủ số thì khoá những người còn lại. */
export function ReviewerPicker({ candidates, loading, max, value, onChange }: Props) {
  const [keyword, setKeyword] = useState('')
  const query = foldSearchText(keyword)
  const people = candidates.filter((c) => matchesSearch(query, c.fullName, c.username))
  const toggle = (id: number) => onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id])

  return (
    <div className="reviewer-picker">
      {candidates.length >= SEARCH_FROM && (
        <Input className="reviewer-picker__search" prefix={<SearchOutlined aria-hidden="true" />} aria-label="Tìm người thẩm định"
          placeholder="Tìm theo tên" allowClear value={keyword} onChange={(e) => setKeyword(e.target.value)} />
      )}
      <div className="reviewer-picker__list" role="group" aria-label="Người thẩm định">
        {people.map((c) => {
          const selected = value.includes(c.id)
          return (
            <button key={c.id} type="button" role="checkbox" aria-checked={selected} className="reviewer-row"
              disabled={!selected && value.length >= max} onClick={() => toggle(c.id)}>
              <ReviewerRow name={c.fullName} role={reviewerRoleLabel(c.roles)}
                trailing={<span className="reviewer-row__check" aria-hidden="true">{selected && <CheckOutlined />}</span>} />
            </button>
          )
        })}
        {people.length === 0 && <p className="reviewer-picker__empty">{loading ? 'Đang tải danh sách…' : 'Không có người phù hợp'}</p>}
      </div>
    </div>
  )
}
