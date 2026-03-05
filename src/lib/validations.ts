import { z } from 'zod';

export const loginSchema = z.object({
  phone: z.string().min(10, 'SĐT phải có ít nhất 10 số').max(15),
  password: z.string().min(6, 'Mật khẩu phải có ít nhất 6 ký tự'),
});

export const registerSchema = z.object({
  phone: z.string().min(10, 'SĐT phải có ít nhất 10 số').max(15),
  password: z.string().min(6, 'Mật khẩu phải có ít nhất 6 ký tự'),
  name: z.string().min(2, 'Tên phải có ít nhất 2 ký tự').max(100),
  role: z.enum(['sale', 'admin']).default('sale'),
});

export const listingSchema = z.object({
  title: z.string().min(5, 'Tiêu đề phải có ít nhất 5 ký tự').max(200),
  address: z.string().min(5, 'Địa chỉ phải có ít nhất 5 ký tự'),
  area_district: z.string().min(1, 'Vui lòng chọn khu vực'),
  price: z.number().min(1, 'Giá phải lớn hơn 0'),
  area_sqm: z.number().min(1, 'Diện tích phải lớn hơn 0'),
  commission_rate: z.number().min(0, 'Hoa hồng phải >= 0').max(100),
  legal_status: z.string().optional(),
  description: z.string().optional(),
  floors: z.number().int().positive().optional(),
  bedrooms: z.number().int().positive().optional(),
  direction: z.string().optional(),
});

export const claimSchema = z.object({
  listing_id: z.string().uuid(),
  phone_last4: z.string().length(4, 'Phải nhập đúng 4 số cuối').regex(/^\d{4}$/, 'Chỉ được nhập số'),
});

export const lockSchema = z.object({
  listing_id: z.string().uuid(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ListingInput = z.infer<typeof listingSchema>;
export type ClaimInput = z.infer<typeof claimSchema>;
export type LockInput = z.infer<typeof lockSchema>;
