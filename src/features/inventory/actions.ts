'use server';

import { revalidatePath } from 'next/cache';
import { requireAuthContext } from '@/lib/auth/session';
import { isAppError } from '@/lib/utils/errors';
import { parseZodError } from '@/lib/validation/common';
import {
  createProductSchema,
  stockAdjustmentSchema,
  updateProductSchema,
} from '@/lib/validation/inventory';
import {
  adjustStock,
  createProduct,
  updateProduct,
} from '@/services/inventory/inventory-mutations';

export interface ActionResult<T = unknown> {
  ok: boolean;
  message: string;
  fieldErrors?: Record<string, string>;
  data?: T;
}

export async function createProductAction(
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  try {
    const ctx = await requireAuthContext('inventory:write');
    const parsed = createProductSchema.safeParse({
      sku: formData.get('sku'),
      name: formData.get('name'),
      description: formData.get('description') ?? '',
      category: formData.get('category'),
      unitPrice: formData.get('unitPrice'),
      reorderLevel: formData.get('reorderLevel'),
      unit: formData.get('unit') || 'pcs',
      initialWarehouseId: formData.get('initialWarehouseId') || undefined,
      initialStock: formData.get('initialStock') || 0,
    });

    if (!parsed.success) {
      return {
        ok: false,
        message: 'Please correct the highlighted fields.',
        fieldErrors: parseZodError(parsed.error),
      };
    }

    const created = await createProduct(ctx, parsed.data);
    revalidatePath('/inventory');
    revalidatePath('/dashboard');
    return {
      ok: true,
      message: `Created product ${created.sku}.`,
      data: { id: created.id },
    };
  } catch (error) {
    return {
      ok: false,
      message: isAppError(error) ? error.message : 'Unable to create product.',
    };
  }
}

export async function updateProductAction(
  productId: string,
  formData: FormData
): Promise<ActionResult> {
  try {
    const ctx = await requireAuthContext('inventory:write');
    const parsed = updateProductSchema.safeParse({
      name: formData.get('name') || undefined,
      description: formData.get('description') ?? undefined,
      category: formData.get('category') || undefined,
      unitPrice: formData.get('unitPrice') || undefined,
      reorderLevel: formData.get('reorderLevel') ?? undefined,
      unit: formData.get('unit') || undefined,
    });

    if (!parsed.success) {
      return {
        ok: false,
        message: 'Please correct the highlighted fields.',
        fieldErrors: parseZodError(parsed.error),
      };
    }

    await updateProduct(ctx, productId, parsed.data);
    revalidatePath('/inventory');
    revalidatePath(`/inventory/${productId}`);
    revalidatePath('/dashboard');
    return { ok: true, message: 'Product updated.' };
  } catch (error) {
    return {
      ok: false,
      message: isAppError(error) ? error.message : 'Unable to update product.',
    };
  }
}

export async function adjustStockAction(
  formData: FormData
): Promise<ActionResult> {
  try {
    const ctx = await requireAuthContext('inventory:adjust');
    const parsed = stockAdjustmentSchema.safeParse({
      productId: formData.get('productId'),
      warehouseId: formData.get('warehouseId'),
      delta: formData.get('delta'),
      reason: formData.get('reason'),
    });

    if (!parsed.success) {
      return {
        ok: false,
        message: 'Please correct the highlighted fields.',
        fieldErrors: parseZodError(parsed.error),
      };
    }

    const result = await adjustStock(ctx, parsed.data);
    revalidatePath('/inventory');
    revalidatePath(`/inventory/${parsed.data.productId}`);
    revalidatePath('/inventory/history');
    revalidatePath('/dashboard');
    return {
      ok: true,
      message: `Stock updated. Available: ${result.available} (On hand: ${result.onHand}, Reserved: ${result.reserved}).`,
    };
  } catch (error) {
    return {
      ok: false,
      message: isAppError(error) ? error.message : 'Unable to adjust stock.',
    };
  }
}
