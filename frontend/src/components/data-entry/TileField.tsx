import type { ReactNode } from 'react'

export interface TileFieldProps {
  icon: ReactNode
  /** Một trường của SheetForm (FormInput, FormSelect, FormSwitch…). */
  children: ReactNode
}

/** Hàng nhập liệu có biểu tượng nét xám ở đầu, kiểu danh sách Cài đặt của iOS. Dùng trong FormSection. */
export function TileField({ icon, children }: TileFieldProps) {
  return (
    <div className="tile-field">
      <span className="field-tile" aria-hidden="true">{icon}</span>
      {children}
    </div>
  )
}
