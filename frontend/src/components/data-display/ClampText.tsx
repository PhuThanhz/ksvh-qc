import { Tooltip } from 'antd'
import { useRef, useState } from 'react'

export interface ClampTextProps {
  text: string
  className?: string
  minWidth?: number
  onClick?: () => void
}

/**
 * Chữ dài trong bảng: một dòng (ngoài bảng: tối đa 2 dòng), rê chuột (hoặc chạm trên máy tính bảng) hiện đủ nội dung.
 * Tooltip chỉ bật khi chữ thật sự bị cắt, tránh hiện thừa.
 */
export function ClampText({ text, className, minWidth, onClick }: ClampTextProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const [open, setOpen] = useState(false)

  const handleOpenChange = (next: boolean) => {
    const el = ref.current
    setOpen(next && el !== null && (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1))
  }

  return (
    <Tooltip title={text} open={open} onOpenChange={handleOpenChange} trigger={onClick ? ['hover'] : ['hover', 'click']} styles={{ root: { maxWidth: 420 } }}>
      <span ref={ref} className={className ? `cell-clamp-2 ${className}` : 'cell-clamp-2'} style={{ minWidth }} onClick={onClick}>
        {text}
      </span>
    </Tooltip>
  )
}
