import { z } from 'zod'

/** Khớp EmailChangeRequest ở backend. */
export const emailChangeSchema = z.object({
  newEmail: z.string().trim().min(1, 'Vui lòng nhập email mới').max(254, 'Email tối đa 254 ký tự').pipe(z.email('Email không đúng định dạng')),
  currentPassword: z.string().min(1, 'Vui lòng nhập mật khẩu hiện tại'),
})
export type EmailChangeValues = z.infer<typeof emailChangeSchema>

export const emailCodeSchema = z.object({
  code: z.string().trim().regex(/^\d{6}$/, 'Mã xác nhận gồm 6 chữ số'),
})
export type EmailCodeValues = z.infer<typeof emailCodeSchema>

/** Khớp PhoneUpdateRequest ở backend; để trống = xoá số. */
export const phoneSchema = z.object({
  phone: z
    .string()
    .trim()
    .max(20, 'Số điện thoại tối đa 20 ký tự')
    .regex(/^[0-9 +().-]*$/, 'Số điện thoại chỉ gồm số và các ký tự + ( ) . -'),
})
export type PhoneValues = z.infer<typeof phoneSchema>
