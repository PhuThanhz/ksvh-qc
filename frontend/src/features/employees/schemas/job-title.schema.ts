import { z } from 'zod'

/** Khớp JobTitleRequest ở backend (mã chức danh do máy chủ tự sinh). */
export const jobTitleSchema = z.object({
  name: z.string().trim().min(1, 'Vui lòng nhập tên chức danh').max(150, 'Tên chức danh tối đa 150 ký tự'),
  active: z.boolean(),
})
export type JobTitleFormValues = z.infer<typeof jobTitleSchema>
