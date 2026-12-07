import {z} from 'zod';
export const businessDetails=z.object({
  audience:z.string().trim().max(600).optional(),
  problem:z.string().trim().max(600).optional(),
  price:z.string().trim().max(160).optional(),
  location:z.string().trim().max(160).optional(),
  contact:z.string().trim().max(300).optional(),
  metric:z.object({kind:z.enum(['users','sales','subscribers']),count:z.number().int().nonnegative(),asOf:z.iso.date()}).strict().optional()
}).strict().optional();
