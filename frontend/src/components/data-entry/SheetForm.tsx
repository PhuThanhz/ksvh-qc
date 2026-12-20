import { Form, type FormProps } from 'antd'
import type { ReactNode } from 'react'

const LABEL_WIDTH = '200px'

export interface SheetFormProps<T> extends Pick<FormProps<T>, 'form' | 'disabled' | 'onFinish'> {
  /** Form dùng react-hook-form: gửi khi nhấn Enter. Form của antd dùng `form` + `onFinish`. */
  onSubmit?: () => void
  /** Nhãn luôn nằm trên ô nhập (cột hẹp, hoặc nhiều trường cạnh nhau). */
  stacked?: boolean
  className?: string
  children: ReactNode
}

/**
 * Form nhập liệu trong SheetModal / DetailDrawer `form`: mỗi trường một hàng, nhãn bên trái, ô nhập có nền xám bên phải,
 * ngăn nhau bằng vạch mảnh (xem sheet-form.css). Điện thoại: nhãn nằm trên ô nhập. Bên trong dùng FormSection.
 */
export function SheetForm<T = unknown>({ onSubmit, onFinish, stacked, className, children, ...rest }: SheetFormProps<T>) {
  return (
    <Form<T>
      {...rest}
      className={['sheet-form', stacked && 'sheet-form--stacked', className].filter(Boolean).join(' ')}
      layout="horizontal"
      variant="borderless"
      labelAlign="start"
      labelWrap
      colon={false}
      labelCol={{ flex: LABEL_WIDTH }}
      wrapperCol={{ flex: '1 1 0' }}
      onFinish={onSubmit ?? onFinish}
    >
      {onSubmit && <button type="submit" hidden />}
      {children}
    </Form>
  )
}
