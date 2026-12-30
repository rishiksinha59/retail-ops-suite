import { requireAuthContext } from '@/lib/auth/session';
import { getTenantWarehouseById, listTenantWarehouses } from '@/lib/dal/tenant';
import { AppError } from '@/lib/utils/errors';
import { jsonError, jsonOk } from '@/lib/utils/http';

export async function GET(request: Request) {
  try {
    const ctx = await requireAuthContext('inventory:read');
    const url = new URL(request.url);
    const id = url.searchParams.get('id');

    if (id) {
      const warehouse = await getTenantWarehouseById(ctx.tenantId, id);
      if (!warehouse) {
        throw new AppError('Warehouse not found.', 404, 'WAREHOUSE_NOT_FOUND');
      }
      return jsonOk(warehouse);
    }

    const warehouses = await listTenantWarehouses(ctx.tenantId);
    return jsonOk(warehouses);
  } catch (error) {
    return jsonError(error);
  }
}
