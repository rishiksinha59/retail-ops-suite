import { z } from 'zod';
import { paginationSchema } from './common';

export const ORDER_STATUS_VALUES = [
  'DRAFT',
  'SUBMITTED',
  'APPROVED',
  'PACKED',
  'DISPATCHED',
  'DELIVERED',
  'REJECTED',
  'CANCELLED',
] as const;

export const ORDER_ACTION_VALUES = [
  'SUBMIT',
  'APPROVE',
  'REJECT',
  'PACK',
  'DISPATCH',
  'DELIVER',
  'CANCEL',
] as const;

export const createCustomerSchema = z.object({
  name: z.string().trim().min(2, 'Store name is required.').max(120),
  contactName: z.string().trim().min(2, 'Contact person is required.').max(80),
  email: z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address.')),
  phone: z.string().trim().min(7, 'Phone number is required.').max(24),
  city: z.string().trim().min(2, 'City is required.').max(60),
  state: z.string().trim().min(2, 'State is required.').max(60),
  gstin: z.string().trim().max(20).optional().default(''),
});

export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;

export const orderLineInputSchema = z.object({
  productId: z.string().trim().min(1, 'Select a product.'),
  warehouseId: z.string().trim().min(1, 'Select a warehouse.'),
  quantity: z.coerce
    .number()
    .int('Quantity must be a whole number.')
    .positive('Quantity must be at least 1.')
    .max(100_000, 'Quantity exceeds maximum per line.'),
});

export const createOrderSchema = z.object({
  customerId: z.string().trim().min(1, 'Select a retail store customer.'),
  notes: z.string().trim().max(500).optional().default(''),
  submitImmediately: z.boolean().optional().default(false),
  idempotencyKey: z.string().trim().min(8).max(128).optional(),
  items: z
    .array(orderLineInputSchema)
    .min(1, 'Add at least one product line item.')
    .max(50, 'Maximum 50 line items per order.'),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;

export const transitionOrderSchema = z.object({
  action: z.enum(ORDER_ACTION_VALUES),
  notes: z.string().trim().max(400).optional().default(''),
  idempotencyKey: z.string().trim().min(8, 'Valid idempotencyKey is required.').max(128),
});

export type TransitionOrderInput = z.infer<typeof transitionOrderSchema>;

export const orderQuerySchema = paginationSchema.extend({
  search: z.string().trim().max(100).optional().default(''),
  status: z.enum(['all', ...ORDER_STATUS_VALUES]).optional().default('all'),
  customerId: z.string().trim().max(80).optional().default(''),
  minAmount: z.coerce.number().finite().min(0).optional(),
  sortBy: z
    .enum(['createdAt', 'totalAmount', 'orderNumber', 'status'])
    .optional()
    .default('createdAt'),
  sortDir: z.enum(['asc', 'desc']).optional().default('desc'),
});

export type OrderQueryInput = z.infer<typeof orderQuerySchema>;
