import 'server-only';
import type { Document } from 'mongodb';
import { getDb } from '@/lib/db/client';
import { getCollections } from '@/lib/db/collections';
import { assertTenantId, listTenantWarehouses } from '@/lib/dal/tenant';
import type { PaginatedResult } from '@/types/api';
import type { StockMovementItem } from '@/types/inventory';
import type { MovementQueryInput } from '@/lib/validation/inventory';

export async function listStockMovements(
  tenantId: string,
  query: MovementQueryInput
): Promise<PaginatedResult<StockMovementItem>> {
  const scopedTenantId = assertTenantId(tenantId);
  const db = await getDb();
  const cols = getCollections(db);

  const filter: Document = { tenantId: scopedTenantId };
  if (query.productId) filter.productId = query.productId;
  if (query.warehouseId && query.warehouseId !== 'all') {
    filter.warehouseId = query.warehouseId;
  }
  if (query.movementType && query.movementType !== 'all') {
    filter.movementType = query.movementType;
  }

  const skip = (query.page - 1) * query.pageSize;
  const [docs, total, warehouses] = await Promise.all([
    cols.stockMovements
      .find(filter, {
        projection: {
          _id: 1,
          productId: 1,
          warehouseId: 1,
          movementType: 1,
          quantityDelta: 1,
          reservedDelta: 1,
          onHandAfter: 1,
          reservedAfter: 1,
          reason: 1,
          orderId: 1,
          orderNumber: 1,
          performedBy: 1,
          performedByName: 1,
          createdAt: 1,
        },
      })
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(query.pageSize)
      .toArray(),
    cols.stockMovements.countDocuments(filter),
    listTenantWarehouses(scopedTenantId),
  ]);

  const productIds = [...new Set(docs.map((d) => d.productId))];
  const products =
    productIds.length > 0
      ? await cols.products
          .find(
            { tenantId: scopedTenantId, _id: { $in: productIds } },
            { projection: { _id: 1, sku: 1, name: 1 } }
          )
          .toArray()
      : [];

  const productMap = new Map(products.map((p) => [p._id, p]));
  const whMap = new Map(warehouses.map((w) => [w.id, w]));

  const items: StockMovementItem[] = docs.map((d) => {
    const product = productMap.get(d.productId);
    const wh = whMap.get(d.warehouseId);
    return {
      id: d._id,
      productId: d.productId,
      sku: product?.sku ?? '—',
      productName: product?.name ?? 'Unknown product',
      warehouseId: d.warehouseId,
      warehouseCode: wh?.code ?? '—',
      warehouseName: wh?.name ?? 'Unknown warehouse',
      movementType: d.movementType,
      quantityDelta: d.quantityDelta,
      reservedDelta: d.reservedDelta,
      onHandAfter: d.onHandAfter,
      reservedAfter: d.reservedAfter,
      reason: d.reason,
      orderId: d.orderId,
      orderNumber: d.orderNumber,
      performedBy: d.performedBy,
      performedByName: d.performedByName,
      createdAt: d.createdAt.toISOString(),
    };
  });

  return {
    items,
    total,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
  };
}
