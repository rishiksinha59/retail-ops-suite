import { requireAuthContext } from '@/lib/auth/session';
import { AppError } from '@/lib/utils/errors';
import { jsonError, jsonOk } from '@/lib/utils/http';
import { parseZodError } from '@/lib/validation/common';
import { createCustomerSchema } from '@/lib/validation/orders';
import { listCustomers } from '@/services/orders/order-queries';
import { createCustomer } from '@/services/orders/order-mutations';

export async function GET(request: Request) {
  try {
    const ctx = await requireAuthContext('customer:read');
    const url = new URL(request.url);
    const search = url.searchParams.get('search') ?? '';
    const customers = await listCustomers(ctx.tenantId, search);
    return jsonOk(customers);
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireAuthContext('customer:write');
    const body: unknown = await request.json().catch(() => null);
    const parsed = createCustomerSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        'Invalid customer payload.',
        400,
        'VALIDATION_ERROR',
        parseZodError(parsed.error)
      );
    }
    const created = await createCustomer(ctx, parsed.data);
    return jsonOk(created, 201);
  } catch (error) {
    return jsonError(error);
  }
}
