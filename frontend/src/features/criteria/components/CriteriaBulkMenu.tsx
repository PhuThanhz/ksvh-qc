import { DownOutlined } from '@ant-design/icons'
import { useQueryClient } from '@tanstack/react-query'
import { Button, Dropdown } from 'antd'
import { useState } from 'react'
import { ExcelImportModal } from '@/components/excel'
import { criteriaExcelApi } from '@/features/criteria/api/criteria.api'
import { criteriaKeys } from '@/features/criteria/api/criteria.keys'
import { getErrorMessage } from '@/lib/http'

export interface CriteriaBulkMenuProps {
  onManyRows: () => void
  /** Gọi khi đóng hộp thoại sau khi đã nhập file thành công. */
  onImportFinished: () => void
}

/** Menu "Nhập nhiều" trong form tiêu chí: gõ nhiều dòng, hoặc nhập file Excel (cùng luồng với nút ở đầu trang). */
export function CriteriaBulkMenu({ onManyRows, onImportFinished }: CriteriaBulkMenuProps) {
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)
  const [imported, setImported] = useState(false)

  const handleClose = () => {
    setOpen(false)
    if (imported) onImportFinished()
    setImported(false)
  }

  return (
    <>
      <Dropdown
        trigger={['click']}
        placement="bottomRight"
        menu={{
          items: [
            { key: 'rows', label: 'Nhập nhiều dòng', onClick: onManyRows },
            { key: 'excel', label: 'Nhập từ Excel', onClick: () => setOpen(true) },
          ],
        }}
      >
        <Button icon={<DownOutlined style={{ fontSize: 10 }} />} iconPlacement="end">Nhập nhiều</Button>
      </Dropdown>
      <ExcelImportModal
        open={open}
        title="Nhập nhóm tiêu chí & tiêu chí từ Excel"
        sheets={['Nhóm tiêu chí', 'Tiêu chí']}
        onDownloadTemplate={criteriaExcelApi.criteriaTemplate}
        onUpload={criteriaExcelApi.importCriteria}
        onImported={() => {
          setImported(true)
          void qc.invalidateQueries({ queryKey: criteriaKeys.all })
        }}
        onClose={handleClose}
        errorMessage={getErrorMessage}
      />
    </>
  )
}
