import { CheckOutlined, CloseOutlined } from '@ant-design/icons'
import { Popup } from 'antd-mobile'
import { useState } from 'react'
import { QcListSearch } from './QcListSearch'
import { QcSelect } from './QcSelect'
import {
  EMPTY_TASK_DETAILS, TASK_DUE_OPTIONS, TASK_KIND_OPTIONS, TASK_MODE_OPTIONS,
  type TaskDetails, type TaskFilter, type TaskFilterOption,
} from './taskFilters'
import { foldSearchText, matchesSearch } from '@/utils/search-text'

interface Option {
  value: string
  label: string
}

interface Props {
  details: TaskDetails
  status: TaskFilter
  statuses: readonly TaskFilterOption[]
  restaurants: Option[]
  months: Option[]
  countMatches: (details: TaskDetails, status: TaskFilter) => number
  onApply: (details: TaskDetails, status: TaskFilter) => void
  onClose: () => void
}

export function TaskFilterSheet({ details, status, statuses, restaurants, months, countMatches, onApply, onClose }: Props) {
  const [draft, setDraft] = useState(details)
  const [draftStatus, setDraftStatus] = useState(status)
  const [search, setSearch] = useState('')
  const query = foldSearchText(search)
  const visibleRestaurants = restaurants.filter(({ label }) => matchesSearch(query, label))
  const fields = [
    { key: 'kind', label: 'Loại kiểm tra', options: TASK_KIND_OPTIONS },
    { key: 'mode', label: 'Hình thức', options: TASK_MODE_OPTIONS },
    { key: 'due', label: 'Hạn chấm', options: TASK_DUE_OPTIONS },
    { key: 'month', label: 'Tháng', options: months },
  ] as const

  return (
    <Popup visible onMaskClick={onClose} position="bottom" bodyClassName="qc-filter-sheet qc-task-sheet">
      <div className="qc-filter-sheet__head">
        <h2 id="qc-task-sheet-title" className="qc-filter-sheet__title">Bộ lọc công việc</h2>
        <button type="button" aria-label="Đóng bộ lọc" className="qc-filter-sheet__close" onClick={onClose}>
          <CloseOutlined aria-hidden="true" />
        </button>
      </div>

      <div className="qc-filter-sheet__body" role="group" aria-labelledby="qc-task-sheet-title">
        <div className="qc-filter-fields">
          <div className="qc-filter-field">
            <span>Trạng thái</span>
            <QcSelect label="Trạng thái phiếu" value={draftStatus} onChange={setDraftStatus}
              options={statuses.map((option) => ({ value: option.key, label: option.label }))} />
          </div>
          {fields.map(({ key, label, options }) => (
            <div key={key} className="qc-filter-field">
              <span>{label}</span>
              <QcSelect label={label} value={draft[key]} onChange={(value) => setDraft({ ...draft, [key]: value })}
                options={[{ value: '', label: 'Tất cả' }, ...options]} />
            </div>
          ))}
        </div>

        <div className="qc-filter-sheet__group">
          <div className="qc-filter-sheet__label">Nhà hàng</div>
          <QcListSearch label="Tìm nhà hàng trong bộ lọc" placeholder="Tìm nhà hàng" value={search} onChange={setSearch} />
          <div className="qc-sheet-list">
            {[{ value: '', label: 'Tất cả nhà hàng' }, ...visibleRestaurants].map(({ value, label }) => (
              <button
                key={value}
                type="button"
                aria-pressed={draft.restaurant === value}
                className={draft.restaurant === value ? 'qc-sheet-row qc-sheet-row--active' : 'qc-sheet-row'}
                onClick={() => setDraft({ ...draft, restaurant: value })}
              >
                <span className="qc-sheet-row__label">{label}</span>
                {draft.restaurant === value && <CheckOutlined aria-hidden="true" className="qc-sheet-row__check" />}
              </button>
            ))}
            {query && visibleRestaurants.length === 0 && <p className="qc-list-message">Không tìm thấy nhà hàng phù hợp.</p>}
          </div>
        </div>
      </div>

      <div className="qc-filter-sheet__foot">
        <button type="button" className="qc-filter-sheet__reset" onClick={() => {
          setDraft(EMPTY_TASK_DETAILS)
          setDraftStatus('all')
          setSearch('')
        }}>Đặt lại</button>
        <button type="button" className="qc-filter-sheet__apply" onClick={() => onApply(draft, draftStatus)}>
          Xem {countMatches(draft, draftStatus)} phiếu
        </button>
      </div>
    </Popup>
  )
}
