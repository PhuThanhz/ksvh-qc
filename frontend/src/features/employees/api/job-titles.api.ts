import type { JobTitle, JobTitleListParams, JobTitlePayload } from '@/features/employees/employees.types'
import { api, downloadFile, uploadExcel } from '@/lib/http'
import type { Id, PageResponse } from '@/types/common.types'

const PATH = {
  excelExport: '/job-titles/export',
  excelTemplate: '/job-titles/import-template',
  excelImport: '/job-titles/import',
  list: '/job-titles',
  jobTitle: (id: Id) => `/job-titles/${id}`,
} as const

export const jobTitlesApi = {
  list: ({ keyword, ...rest }: JobTitleListParams) =>
    api.get<PageResponse<JobTitle>>(PATH.list, { params: { ...rest, keyword: keyword || undefined } }).then((r) => r.data),
  get: (id: Id) => api.get<JobTitle>(PATH.jobTitle(id)).then((r) => r.data),
  create: (body: JobTitlePayload) => api.post<JobTitle>(PATH.list, body).then((r) => r.data),
  update: (id: Id, body: JobTitlePayload) => api.put<JobTitle>(PATH.jobTitle(id), body).then((r) => r.data),
  delete: (id: Id) => api.delete<void>(PATH.jobTitle(id)).then((r) => r.data),
}

/** Nhập / xuất Excel danh mục chức danh. */
export const jobTitlesExcelApi = {
  export: () => downloadFile(PATH.excelExport),
  template: () => downloadFile(PATH.excelTemplate),
  import: (file: File, commit: boolean) => uploadExcel(PATH.excelImport, file, commit),
}
