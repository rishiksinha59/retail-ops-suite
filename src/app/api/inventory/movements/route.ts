import { requireAuthContext } from '@/lib/auth/session';
import { AppError } from '@/lib/utils/errors';
import { jsonError, jsonOk } from '@/lib/utils/http';
import { parseZodError } from '@/lib/validation/common';
import { movementQuerySchema } from '@/lib/validation/inventory';
import { listStockMovements } from '@/services/inventory/movement-queries';

export async function GET(request: Request) {
  try {
    const ctx = await requireAuthContext('inventory:read');
    const url = new URL(request.url);
    const parsed = movementQuerySchema.safeParse(
      Object.fromEntries(url.searchParams.entries())
    );
    if (!parsed.success) {
      throw new AppError(
        'Invalid stock movement query parameters.',
        400,
        'VALIDATION_ERROR',
        parseZodError(parsed.error)
      );
    }

    const result = await listStockMovements(ctx.tenantId, parsed.data);
    return jsonOk(result);
  } catch (error) {
    return jsonError(error);
  }
}
