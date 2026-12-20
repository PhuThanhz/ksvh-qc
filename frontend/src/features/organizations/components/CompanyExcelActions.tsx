import { useQueryClient } from '@tanstack/react-query'
import { ExcelActions } from '@/components/excel'
import { companiesExcelApi } from '@/features/organizations/api/organizations.api'
import { organizationKeys } from '@/features/organizations/api/organizations.keys'
import { getErrorMessage } from '@/lib/http'
import { PERMISSIONS, usePermission } from '@/permissions'

/** Nhập / xuất Excel danh mục công ty. */
export function CompanyExcelActions() {
  const qc = useQueryClient()
  const { can } = usePermission()
  return (
    <ExcelActions
      importTitle="Nhập công ty từ Excel"
      sheets={['Công ty']}
      onExport={companiesExcelApi.export}
      onDownloadTemplate={companiesExcelApi.template}
      onUpload={companiesExcelApi.import}
      onImported={() => void qc.invalidateQueries({ queryKey: organizationKeys.all })}
      canImport={can(PERMISSIONS.ORGANIZATION.MANAGE)}
      errorMessage={getErrorMessage}
    />
  )
}
