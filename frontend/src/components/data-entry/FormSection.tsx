import type { ReactNode } from 'react'

export interface FormSectionProps {
  /** Bỏ trống khi form chỉ có một nhóm. */
  title?: ReactNode
  /** Câu giải thích ngắn, nằm dưới thẻ. */
  hint?: ReactNode
  /** Nút phụ bên phải tiêu đề (vd "Lấy toạ độ hiện tại"). */
  extra?: ReactNode
  /** Nhiều trường cạnh nhau thay vì mỗi trường một hàng (dùng với SheetForm `stacked`). */
  grid?: boolean
  children: ReactNode
}

/** Một nhóm hàng trong SheetForm: tiêu đề nhỏ phía trên, thẻ trắng chứa các hàng, chú thích phía dưới. */
export function FormSection({ title, hint, extra, grid, children }: FormSectionProps) {
  return (
    <section className="form-section">
      {(title || extra) && (
        <header className="form-section__head">
          <h3 className="form-section__title">{title}</h3>
          {extra}
        </header>
      )}
      <div className={grid ? 'form-section__card form-section__card--grid' : 'form-section__card'}>{children}</div>
      {hint && <p className="form-section__hint">{hint}</p>}
    </section>
  )
}
