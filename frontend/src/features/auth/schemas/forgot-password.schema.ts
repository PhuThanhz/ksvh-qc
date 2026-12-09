import { z } from 'zod'

export const forgotPasswordSchema = z.object({
  username: z.string().trim().min(1, 'Vui lòng nhập tên đăng nhập').max(50, 'Tên đăng nhập tối đa 50 ký tự'),
})
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>

/** Khớp ResetPasswordRequest ở backend (+ ô nhập lại mật khẩu). */
export const resetPasswordSchema = z
  .object({
    code: z.string().trim().regex(/^\d{6}$/, 'Mã xác nhận gồm 6 chữ số'),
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
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>
