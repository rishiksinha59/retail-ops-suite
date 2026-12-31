import { requireAuthContext } from '@/lib/auth/session';
import { AppError } from '@/lib/utils/errors';
import { jsonError, jsonOk } from '@/lib/utils/http';
import { getOrderDetail } from '@/services/orders/order-queries';

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireAuthContext('order:read');
    const { id } = await context.params;
    const order = await getOrderDetail(ctx.tenantId, ctx.user.role, id);
    if (!order) {
      throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
    }
    return jsonOk(order);
  } catch (error) {
    return jsonError(error);
  }
}
