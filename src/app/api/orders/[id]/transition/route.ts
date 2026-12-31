import { requireAuthContext } from '@/lib/auth/session';
import { AppError } from '@/lib/utils/errors';
import { jsonError, jsonOk } from '@/lib/utils/http';
import { parseZodError } from '@/lib/validation/common';
import { transitionOrderSchema } from '@/lib/validation/orders';
import { transitionOrder } from '@/services/orders/order-transitions';

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireAuthContext('order:read');
    const { id } = await context.params;
    const body: unknown = await request.json().catch(() => null);
    const headerKey = request.headers.get('idempotency-key') ?? undefined;
    const payload =
      body && typeof body === 'object'
        ? {
            ...(body as Record<string, unknown>),
            ...(headerKey ? { idempotencyKey: headerKey } : {}),
          }
        : body;

    const parsed = transitionOrderSchema.safeParse(payload);
    if (!parsed.success) {
      throw new AppError(
        'Invalid transition payload.',
        400,
        'VALIDATION_ERROR',
        parseZodError(parsed.error)
      );
    }

    const result = await transitionOrder(ctx, id, parsed.data);
    return jsonOk(result, 200);
  } catch (error) {
    return jsonError(error);
  }
}
