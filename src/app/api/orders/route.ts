import { requireAuthContext } from '@/lib/auth/session';
import { AppError } from '@/lib/utils/errors';
import { jsonError, jsonOk } from '@/lib/utils/http';
import { parseZodError } from '@/lib/validation/common';
import {
  createOrderSchema,
  orderQuerySchema,
} from '@/lib/validation/orders';
import { listOrders } from '@/services/orders/order-queries';
import { createOrder } from '@/services/orders/order-mutations';

export async function GET(request: Request) {
  try {
    const ctx = await requireAuthContext('order:read');
    const url = new URL(request.url);
    const parsed = orderQuerySchema.safeParse(
      Object.fromEntries(url.searchParams.entries())
    );
    if (!parsed.success) {
      throw new AppError(
        'Invalid order query parameters.',
        400,
        'VALIDATION_ERROR',
        parseZodError(parsed.error)
      );
    }
    const result = await listOrders(ctx.tenantId, ctx.user.role, parsed.data);
    return jsonOk(result);
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireAuthContext('order:create');
    const body: unknown = await request.json().catch(() => null);
    const headerKey = request.headers.get('idempotency-key') ?? undefined;
    const payload =
      body && typeof body === 'object'
        ? { ...(body as Record<string, unknown>), ...(headerKey ? { idempotencyKey: headerKey } : {}) }
        : body;

    const parsed = createOrderSchema.safeParse(payload);
    if (!parsed.success) {
      throw new AppError(
        'Invalid order payload.',
        400,
        'VALIDATION_ERROR',
        parseZodError(parsed.error)
      );
    }

    const created = await createOrder(ctx, parsed.data);
    return jsonOk(created, 201);
  } catch (error) {
    return jsonError(error);
  }
}
