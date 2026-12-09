import { z } from 'zod'

/** Quy tắc mật khẩu mới khớp backend (ChangePasswordRequest): 8–128 ký tự, có cả chữ và số. */
export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Vui lòng nhập mật khẩu hiện tại').max(128, 'Mật khẩu tối đa 128 ký tự'),
    newPassword: z
      .string()
      .min(8, 'Mật khẩu mới tối thiểu 8 ký tự')
      .max(128, 'Mật khẩu tối đa 128 ký tự')
      .regex(/^(?=.*[A-Za-z])(?=.*\d).+$/, 'Mật khẩu phải có cả chữ và số'),
    confirmPassword: z.string().min(1, 'Vui lòng nhập lại mật khẩu mới'),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Mật khẩu nhập lại không khớp',
  })
  .refine((v) => v.newPassword !== v.currentPassword, {
    path: ['newPassword'],
    message: 'Mật khẩu mới phải khác mật khẩu hiện tại',
  })

export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>
