import { CheckOutlined } from '@ant-design/icons'
import type { OrgUnitType } from '@/features/organizations/organizations.types'

const UNIT_TYPE_CARDS: { value: OrgUnitType; title: string; subtitle: string }[] = [
  {
    value: 'RESTAURANT',
    title: 'Nhà hàng / Cơ sở vận hành',
    subtitle: 'Được kiểm tra định kỳ, đột xuất và định vị GPS',
  },
  {
    value: 'DEPARTMENT',
    title: 'Phòng ban / Khối văn phòng',
    subtitle: 'Phòng nghiệp vụ, bếp trung tâm, trung tâm điều hành',
  },
]

export interface OrgUnitTypePickerProps {
  value: OrgUnitType
  onChange: (value: OrgUnitType) => void
}

/** Hai thẻ chọn phân loại đơn vị: Nhà hàng / Phòng ban. */
export function OrgUnitTypePicker({ value, onChange }: OrgUnitTypePickerProps) {
  return (
    <div className="choice-cards" role="radiogroup" aria-label="Phân loại đơn vị">
      {UNIT_TYPE_CARDS.map((card) => {
        const selected = value === card.value
        return (
          <button
            key={card.value}
            type="button"
            role="radio"
            aria-checked={selected}
            className={selected ? 'choice-card is-selected' : 'choice-card'}
            onClick={() => onChange(card.value)}
          >
            <span className="choice-card__text">
              <span className="choice-card__title">{card.title}</span>
              <span className="choice-card__sub">{card.subtitle}</span>
            </span>
            {selected && <CheckOutlined className="choice-card__check" />}
          </button>
        )
      })}
    </div>
  )
}
