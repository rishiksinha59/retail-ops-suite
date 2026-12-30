import { requireAuthContext } from '@/lib/auth/session';
import { AppError } from '@/lib/utils/errors';
import { jsonError, jsonOk } from '@/lib/utils/http';
import { parseZodError } from '@/lib/validation/common';
import { stockAdjustmentSchema } from '@/lib/validation/inventory';
import { adjustStock } from '@/services/inventory/inventory-mutations';

export async function POST(request: Request) {
  try {
    const ctx = await requireAuthContext('inventory:adjust');
    const body: unknown = await request.json().catch(() => null);
    const parsed = stockAdjustmentSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        'Invalid stock adjustment payload.',
        400,
        'VALIDATION_ERROR',
        parseZodError(parsed.error)
      );
    }

    const result = await adjustStock(ctx, parsed.data);
    return jsonOk(result, 200);
  } catch (error) {
    return jsonError(error);
  }
}
