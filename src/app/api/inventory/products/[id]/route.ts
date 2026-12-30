import { requireAuthContext } from '@/lib/auth/session';
import { AppError } from '@/lib/utils/errors';
import { jsonError, jsonOk } from '@/lib/utils/http';
import { parseZodError } from '@/lib/validation/common';
import { updateProductSchema } from '@/lib/validation/inventory';
import { getProductDetail } from '@/services/inventory/inventory-queries';
import { updateProduct } from '@/services/inventory/inventory-mutations';

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireAuthContext('inventory:read');
    const { id } = await context.params;
    const product = await getProductDetail(ctx.tenantId, id);
    if (!product) {
      throw new AppError('Product not found.', 404, 'PRODUCT_NOT_FOUND');
    }
    return jsonOk(product);
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireAuthContext('inventory:write');
    const { id } = await context.params;
    const body: unknown = await request.json().catch(() => null);
    const parsed = updateProductSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        'Invalid product update payload.',
        400,
        'VALIDATION_ERROR',
        parseZodError(parsed.error)
      );
    }

    const updated = await updateProduct(ctx, id, parsed.data);
    return jsonOk(updated);
  } catch (error) {
    return jsonError(error);
  }
}
