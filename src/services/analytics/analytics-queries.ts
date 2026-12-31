import 'server-only';
import { getDb } from '@/lib/db/client';
import { getCollections } from '@/lib/db/collections';
import { assertTenantId, listTenantWarehouses } from '@/lib/dal/tenant';
import type {
  LowStockMetric,
  TopProductMetric,
  WarehouseSummaryMetric,
} from '@/types/analytics';

export interface LowStockSnapshot {
  lowStockCount: number;
  outOfStockCount: number;
  watchlist: LowStockMetric[];
}

export async function getLowStockSnapshot(
  tenantId: string,
  limit = 10
): Promise<LowStockSnapshot> {
  const scopedTenantId = assertTenantId(tenantId);
  const cols = getCollections(await getDb());

  const [facet] = await cols.products
    .aggregate<{
      counts: Array<{ lowStockCount: number; outOfStockCount: number }>;
      watchlist: Array<{
        _id: string;
        sku: string;
        name: string;
        category: string;
        reorderLevel: number;
        onHand: number;
        reserved: number;
        available: number;
      }>;
    }>([
      { $match: { tenantId: scopedTenantId, isActive: true } },
      {
        $lookup: {
          from: 'inventory',
          let: { pid: '$_id' },
          pipeline: [
            { $match: { tenantId: scopedTenantId, $expr: { $eq: ['$productId', '$$pid'] } } },
            { $project: { _id: 0, onHand: 1, reserved: 1 } },
          ],
          as: 'inv',
        },
      },
      {
        $addFields: {
          onHand: { $sum: '$inv.onHand' },
          reserved: { $sum: '$inv.reserved' },
        },
      },
      { $addFields: { available: { $subtract: ['$onHand', '$reserved'] } } },
      {
        $facet: {
          counts: [
            {
              $group: {
                _id: null,
                outOfStockCount: { $sum: { $cond: [{ $lte: ['$available', 0] }, 1, 0] } },
                lowStockCount: {
                  $sum: {
                    $cond: [
                      {
                        $and: [
                          { $gt: ['$available', 0] },
                          { $lte: ['$available', '$reorderLevel'] },
                        ],
                      },
                      1,
                      0,
                    ],
                  },
                },
              },
            },
          ],
          watchlist: [
            { $match: { $expr: { $lte: ['$available', '$reorderLevel'] } } },
            { $addFields: { deficit: { $subtract: ['$reorderLevel', '$available'] } } },
            { $sort: { available: 1, deficit: -1, sku: 1 } },
            { $limit: limit },
            {
              $project: {
                _id: 1,
                sku: 1,
                name: 1,
                category: 1,
                reorderLevel: 1,
                onHand: 1,
                reserved: 1,
                available: 1,
              },
            },
          ],
        },
      },
    ])
    .toArray();

  const counts = facet?.counts[0];
  const rows = facet?.watchlist ?? [];
  return {
    lowStockCount: counts?.lowStockCount ?? 0,
    outOfStockCount: counts?.outOfStockCount ?? 0,
    watchlist: rows.map((r) => ({
      productId: r._id,
      sku: r.sku,
      name: r.name,
      category: r.category,
      available: r.available,
      reserved: r.reserved,
      onHand: r.onHand,
      reorderLevel: r.reorderLevel,
      deficit: r.reorderLevel - r.available,
    })),
  };
}

export async function getLowStockProducts(
  tenantId: string,
  limit = 10
): Promise<LowStockMetric[]> {
  const snapshot = await getLowStockSnapshot(tenantId, limit);
  return snapshot.watchlist;
}

export async function getTopSellingProducts(
  tenantId: string,
  limit = 6
): Promise<TopProductMetric[]> {
  const scopedTenantId = assertTenantId(tenantId);
  const cols = getCollections(await getDb());

  const rows = await cols.orders
    .aggregate<{
      _id: string;
      sku: string;
      name: string;
      unitsSold: number;
      revenue: number;
    }>([
      {
        $match: {
          tenantId: scopedTenantId,
          status: { $in: ['APPROVED', 'PACKED', 'DISPATCHED', 'DELIVERED'] },
        },
      },
      { $unwind: '$lineItems' },
      {
        $group: {
          _id: '$lineItems.productId',
          sku: { $first: '$lineItems.sku' },
          name: { $first: '$lineItems.productName' },
          unitsSold: { $sum: '$lineItems.quantity' },
          revenue: { $sum: '$lineItems.lineTotal' },
        },
      },
      { $sort: { revenue: -1, unitsSold: -1 } },
      { $limit: limit },
    ])
    .toArray();

  return rows.map((r) => ({
    productId: r._id,
    sku: r.sku,
    name: r.name,
    unitsSold: r.unitsSold,
    revenue: Math.round(r.revenue * 100) / 100,
  }));
}

export async function getWarehouseStockSummary(
  tenantId: string
): Promise<WarehouseSummaryMetric[]> {
  const scopedTenantId = assertTenantId(tenantId);
  const cols = getCollections(await getDb());
  const warehouses = await listTenantWarehouses(scopedTenantId);

  const rows = await cols.inventory
    .aggregate<{
      _id: string;
      onHand: number;
      reserved: number;
      inventoryValue: number;
    }>([
      { $match: { tenantId: scopedTenantId } },
      {
        $lookup: {
          from: 'products',
          let: { pid: '$productId' },
          pipeline: [
            { $match: { tenantId: scopedTenantId, $expr: { $eq: ['$_id', '$$pid'] } } },
            { $project: { _id: 0, unitPrice: 1 } },
          ],
          as: 'prod',
        },
      },
      {
        $addFields: {
          unitPrice: { $ifNull: [{ $arrayElemAt: ['$prod.unitPrice', 0] }, 0] },
        },
      },
      {
        $group: {
          _id: '$warehouseId',
          onHand: { $sum: '$onHand' },
          reserved: { $sum: '$reserved' },
          inventoryValue: { $sum: { $multiply: ['$onHand', '$unitPrice'] } },
        },
      },
    ])
    .toArray();

  const rowMap = new Map(rows.map((r) => [r._id, r]));
  return warehouses.map((w) => {
    const stat = rowMap.get(w.id);
    const onHand = stat?.onHand ?? 0;
    const reserved = stat?.reserved ?? 0;
    return {
      warehouseId: w.id,
      code: w.code,
      name: w.name,
      city: w.city,
      onHand,
      reserved,
      available: onHand - reserved,
      inventoryValue: Math.round((stat?.inventoryValue ?? 0) * 100) / 100,
    };
  });
}
