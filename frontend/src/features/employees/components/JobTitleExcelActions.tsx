import { useQueryClient } from '@tanstack/react-query'
import { ExcelActions } from '@/components/excel'
import { jobTitlesExcelApi } from '@/features/employees/api/job-titles.api'
import { employeeKeys, jobTitleKeys } from '@/features/employees/api/employees.keys'
import { getErrorMessage } from '@/lib/http'
import { PERMISSIONS, usePermission } from '@/permissions'

/** Nhập / xuất Excel danh mục chức danh. */
export function JobTitleExcelActions() {
  const qc = useQueryClient()
  const { can } = usePermission()
  return (
    <ExcelActions
      importTitle="Nhập danh mục chức danh từ Excel"
      sheets={['Chức danh']}
      matchNote="Chức danh mới để trống cột mã, hệ thống tự sinh; dòng có mã sẽ cập nhật chức danh đó."
      onExport={jobTitlesExcelApi.export}
      onDownloadTemplate={jobTitlesExcelApi.template}
      onUpload={jobTitlesExcelApi.import}
      onImported={() => {
        void qc.invalidateQueries({ queryKey: jobTitleKeys.all })
        // Hồ sơ nhân viên hiển thị tên chức danh
        void qc.invalidateQueries({ queryKey: employeeKeys.all })
      }}
      canImport={can(PERMISSIONS.EMPLOYEE.MANAGE)}
      errorMessage={getErrorMessage}
    />
  )
}
