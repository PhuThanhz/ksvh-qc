interface Props {
  text: string
  count: number
}

/** Nhãn cho thanh chọn /qc: chữ trên, số đếm nhỏ bên dưới – vừa 3–4 nút trên điện thoại mà không bị cắt. */
export function SegLabel({ text, count }: Props) {
  return (
    <span className="qc-seg-label">
      <span className="qc-seg-label__text">{text}</span>
      <span className="qc-seg-label__count">{count}</span>
    </span>
  )
}
