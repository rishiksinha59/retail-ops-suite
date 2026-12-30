import { requireAuthContext } from '@/lib/auth/session';
import { jsonError, jsonOk } from '@/lib/utils/http';
import { AppError } from '@/lib/utils/errors';
import {
  createProductSchema,
  inventoryQuerySchema,
} from '@/lib/validation/inventory';
import { parseZodError } from '@/lib/validation/common';
import { listProducts } from '@/services/inventory/inventory-queries';
import { createProduct } from '@/services/inventory/inventory-mutations';

export async function GET(request: Request) {
  try {
    const ctx = await requireAuthContext('inventory:read');
    const url = new URL(request.url);
    const parsed = inventoryQuerySchema.safeParse(
      Object.fromEntries(url.searchParams.entries())
    );
    if (!parsed.success) {
      throw new AppError(
        'Invalid inventory query parameters.',
        400,
        'VALIDATION_ERROR',
        parseZodError(parsed.error)
      );
    }

    const result = await listProducts(ctx.tenantId, parsed.data);
    return jsonOk(result);
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireAuthContext('inventory:write');
    const body: unknown = await request.json().catch(() => null);
    const parsed = createProductSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        'Invalid product payload.',
        400,
        'VALIDATION_ERROR',
        parseZodError(parsed.error)
      );
    }

    const created = await createProduct(ctx, parsed.data);
    return jsonOk(created, 201);
  } catch (error) {
    return jsonError(error);
  }
}
