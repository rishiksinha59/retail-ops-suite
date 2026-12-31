import 'server-only';
import { getDb } from '@/lib/db/client';
import { getCollections } from '@/lib/db/collections';
import { assertTenantId } from '@/lib/dal/tenant';
import { WAREHOUSE_VISIBLE_STATUSES } from '@/services/orders/order-rules';
import type { DashboardMetrics, StatusMetric, TrendPoint } from '@/types/analytics';
import type { OrderStatus, Role } from '@/types/domain';
import {
  getLowStockProducts,
  getTopSellingProducts,
  getWarehouseStockSummary,
} from './analytics-queries';

export {
  getLowStockProducts,
  getTopSellingProducts,
  getWarehouseStockSummary,
} from './analytics-queries';

export async function getDashboardMetrics(
  tenantId: string,
  role: Role
): Promise<DashboardMetrics> {
  const scopedTenantId = assertTenantId(tenantId);
  const cols = getCollections(await getDb());
  const thirtyDaysAgo = new Date(Date.now() - 30 * 86_400_000);

  const recentFilter =
    role === 'WAREHOUSE'
      ? { tenantId: scopedTenantId, status: { $in: [...WAREHOUSE_VISIBLE_STATUSES] } }
      : { tenantId: scopedTenantId };

  const [
    statusAgg,
    pendingAbove50kCount,
    stockCountsAgg,
    trendAgg,
    topProducts,
    lowStockWatchlist,
    warehouseSummary,
    recentOrdersRaw,
  ] = await Promise.all([
    cols.orders
      .aggregate<{ _id: OrderStatus; count: number; totalValue: number }>([
        { $match: { tenantId: scopedTenantId } },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            totalValue: { $sum: '$totalAmount' },
          },
        },
      ])
      .toArray(),
    cols.orders.countDocuments({
      tenantId: scopedTenantId,
      status: 'SUBMITTED',
      totalAmount: { $gt: 50_000 },
    }),
    cols.products
      .aggregate<{ lowStockCount: number; outOfStockCount: number }>([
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
            available: { $subtract: [{ $sum: '$inv.onHand' }, { $sum: '$inv.reserved' }] },
          },
        },
        {
          $group: {
            _id: null,
            outOfStockCount: { $sum: { $cond: [{ $lte: ['$available', 0] }, 1, 0] } },
            lowStockCount: {
              $sum: {
                $cond: [
                  { $and: [{ $gt: ['$available', 0] }, { $lte: ['$available', '$reorderLevel'] }] },
                  1,
                  0,
                ],
              },
            },
          },
        },
      ])
      .toArray(),
    cols.orders
      .aggregate<{ _id: string; orderValue: number; orderCount: number }>([
        {
          $match: {
            tenantId: scopedTenantId,
            createdAt: { $gte: thirtyDaysAgo },
            status: { $nin: ['REJECTED', 'CANCELLED'] },
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            orderValue: { $sum: '$totalAmount' },
            orderCount: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ])
      .toArray(),
    getTopSellingProducts(scopedTenantId, 6),
    getLowStockProducts(scopedTenantId, 6),
    getWarehouseStockSummary(scopedTenantId),
    cols.orders
      .find(recentFilter, {
        projection: { _id: 1, orderNumber: 1, customerName: 1, totalAmount: 1, status: 1, createdAt: 1 },
      })
      .sort({ createdAt: -1 })
      .limit(6)
      .toArray(),
  ]);

  const statusOrder: OrderStatus[] = [
    'DRAFT', 'SUBMITTED', 'APPROVED', 'PACKED', 'DISPATCHED', 'DELIVERED', 'REJECTED', 'CANCELLED',
  ];
  const statusMap = new Map(statusAgg.map((s) => [s._id, s]));
  const ordersByStatus: StatusMetric[] = statusOrder.map((status) => ({
    status,
    count: statusMap.get(status)?.count ?? 0,
    totalValue: Math.round((statusMap.get(status)?.totalValue ?? 0) * 100) / 100,
  }));

  const totalOrderValue = statusAgg
    .filter((s) => s._id !== 'REJECTED' && s._id !== 'CANCELLED')
    .reduce((sum, s) => sum + s.totalValue, 0);
  const totalOrders = statusAgg.reduce((sum, s) => sum + s.count, 0);
  const deliveredValue = statusMap.get('DELIVERED')?.totalValue ?? 0;
  const pendingOrdersCount = statusMap.get('SUBMITTED')?.count ?? 0;
  const pendingOrdersValue = statusMap.get('SUBMITTED')?.totalValue ?? 0;

  const trend30d: TrendPoint[] = trendAgg.map((t) => ({
    date: t._id,
    label: t._id.slice(5),
    orderValue: Math.round(t.orderValue),
    orderCount: t.orderCount,
  }));

  return {
    kpis: {
      totalOrderValue: Math.round(totalOrderValue),
      deliveredValue: Math.round(deliveredValue),
      totalOrders,
      pendingOrdersCount,
      pendingOrdersValue: Math.round(pendingOrdersValue),
      pendingAbove50kCount,
      lowStockCount: stockCountsAgg[0]?.lowStockCount ?? 0,
      outOfStockCount: stockCountsAgg[0]?.outOfStockCount ?? 0,
      totalAvailableUnits: warehouseSummary.reduce((s, w) => s + w.available, 0),
      totalReservedUnits: warehouseSummary.reduce((s, w) => s + w.reserved, 0),
    },
    ordersByStatus,
    topProducts,
    lowStockWatchlist,
    warehouseSummary,
    trend30d,
    recentOrders: recentOrdersRaw.map((o) => ({
      id: o._id,
      orderNumber: o.orderNumber,
      customerName: o.customerName,
      totalAmount: o.totalAmount,
      status: o.status,
      createdAt: o.createdAt.toISOString(),
    })),
  };
}
