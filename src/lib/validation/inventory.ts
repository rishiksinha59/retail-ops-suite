import { z } from 'zod';
import { paginationSchema } from './common';

export const SKU_REGEX = /^[A-Z0-9][A-Z0-9-]{2,31}$/;

export const inventoryQuerySchema = paginationSchema.extend({
  search: z.string().trim().max(100).optional().default(''),
  category: z.string().trim().max(60).optional().default(''),
  warehouseId: z.string().trim().max(80).optional().default(''),
  stockStatus: z
    .enum(['all', 'attention', 'healthy', 'low', 'out'])
    .optional()
    .default('all'),
  sortBy: z
    .enum(['name', 'sku', 'unitPrice', 'available', 'updatedAt'])
    .optional()
    .default('sku'),
  sortDir: z.enum(['asc', 'desc']).optional().default('asc'),
});

export type InventoryQueryInput = z.infer<typeof inventoryQuerySchema>;

export const movementQuerySchema = paginationSchema.extend({
  productId: z.string().trim().max(80).optional().default(''),
  warehouseId: z.string().trim().max(80).optional().default(''),
  movementType: z
    .enum(['all', 'INITIAL', 'ADJUSTMENT', 'RESERVE', 'RELEASE', 'DISPATCH'])
    .optional()
    .default('all'),
});

export type MovementQueryInput = z.infer<typeof movementQuerySchema>;

export const createProductSchema = z.object({
  sku: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .refine((v) => SKU_REGEX.test(v), {
      message: 'SKU must be 3–32 chars (A-Z, 0-9, hyphens).',
    }),
  name: z.string().trim().min(2, 'Product name is required.').max(120),
  description: z.string().trim().max(500).optional().default(''),
  category: z.string().trim().min(2, 'Category is required.').max(60),
  unitPrice: z.coerce
    .number()
    .finite()
    .positive('Unit price must be greater than zero.')
    .max(100_000_000),
  reorderLevel: z.coerce
    .number()
    .int('Reorder level must be a whole number.')
    .min(0, 'Reorder level cannot be negative.')
    .max(1_000_000),
  unit: z.string().trim().min(1).max(24).optional().default('pcs'),
  initialWarehouseId: z.string().trim().max(80).optional(),
  initialStock: z.coerce.number().int().min(0).max(1_000_000).optional().default(0),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;

export const updateProductSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(500).optional(),
  category: z.string().trim().min(2).max(60).optional(),
  unitPrice: z.coerce.number().finite().positive().max(100_000_000).optional(),
  reorderLevel: z.coerce.number().int().min(0).max(1_000_000).optional(),
  unit: z.string().trim().min(1).max(24).optional(),
  isActive: z.boolean().optional(),
});

export type UpdateProductInput = z.infer<typeof updateProductSchema>;

export const stockAdjustmentSchema = z.object({
  productId: z.string().trim().min(1, 'Product is required.'),
  warehouseId: z.string().trim().min(1, 'Warehouse is required.'),
  delta: z.coerce
    .number()
    .int('Adjustment must be a whole number.')
    .refine((v) => v !== 0, 'Adjustment cannot be zero.')
    .refine((v) => Math.abs(v) <= 100_000, 'Adjustment magnitude exceeds limit.'),
  reason: z
    .string()
    .trim()
    .min(3, 'Provide a reason (min 3 characters).')
    .max(240),
});

export type StockAdjustmentInput = z.infer<typeof stockAdjustmentSchema>;
