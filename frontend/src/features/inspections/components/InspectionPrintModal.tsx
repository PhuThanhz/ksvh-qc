import { PrinterOutlined } from '@ant-design/icons'
import { Button, Modal } from 'antd'
import { createPortal } from 'react-dom'
import { InspectionPrintDocument } from '@/features/inspections/components/InspectionPrintDocument'
import type { InspectionResponse } from '@/features/inspections/inspection.types'

interface Props {
  open: boolean
  inspection?: InspectionResponse | null
  onClose: () => void
}

/**
 * Xem trước rồi in biên bản. Bản in là một bản sao đặt thẳng trong body (print-report.css chỉ hiện nó khi in),
 * nhờ vậy nội dung dài tự chia trang, không bị khung cuộn của cửa sổ cắt mất.
 */
export function InspectionPrintModal({ open, inspection: ins, onClose }: Props) {
  if (!ins) return null
  return (
    <>
      <Modal
        open={open}
        onCancel={onClose}
        title="Xem trước biên bản"
        width={880}
        centered
        className="print-preview"
        footer={[
          <Button key="close" onClick={onClose}>Đóng</Button>,
          <Button key="print" type="primary" icon={<PrinterOutlined />} onClick={() => window.print()}>In hoặc lưu PDF</Button>,
        ]}
      >
        <InspectionPrintDocument inspection={ins} />
      </Modal>
      {open && createPortal(<div className="print-portal" aria-hidden="true"><InspectionPrintDocument inspection={ins} /></div>, document.body)}
    </>
  )
}
