import 'server-only';
import { getDb } from '@/lib/db/client';
import { getCollections } from '@/lib/db/collections';
import { assertTenantId } from '@/lib/dal/tenant';

export interface OrderableProductItem {
  id: string;
  sku: string;
  name: string;
  unitPrice: number;
  stockByWarehouse: Record<string, number>;
}

/**
 * Loads all active tenant SKUs with per-warehouse available stock for order creation.
 * Uses two lightweight indexed projections instead of the paginated catalog cap.
 */
export async function listOrderableProducts(
  tenantId: string
): Promise<OrderableProductItem[]> {
  const scopedTenantId = assertTenantId(tenantId);
  const cols = getCollections(await getDb());

  const [products, invRows] = await Promise.all([
    cols.products
      .find(
        { tenantId: scopedTenantId, isActive: true },
        { projection: { _id: 1, sku: 1, name: 1, unitPrice: 1 } }
      )
      .sort({ sku: 1 })
      .toArray(),
    cols.inventory
      .find(
        { tenantId: scopedTenantId },
        { projection: { _id: 0, productId: 1, warehouseId: 1, onHand: 1, reserved: 1 } }
      )
      .toArray(),
  ]);

  const stockMap = new Map<string, Record<string, number>>();
  for (const row of invRows) {
    let byWh = stockMap.get(row.productId);
    if (!byWh) {
      byWh = {};
      stockMap.set(row.productId, byWh);
    }
    byWh[row.warehouseId] = row.onHand - row.reserved;
  }

  return products.map((p) => ({
    id: p._id,
    sku: p.sku,
    name: p.name,
    unitPrice: p.unitPrice,
    stockByWarehouse: stockMap.get(p._id) ?? {},
  }));
}
