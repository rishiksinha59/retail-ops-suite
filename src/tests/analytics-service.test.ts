import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { getDb, resetMongoClientForTests } from '@/lib/db/client';
import { getCollections } from '@/lib/db/collections';
import { ensureIndexes } from '@/lib/db/indexes';
import { createProduct } from '@/services/inventory/inventory-mutations';
import { createCustomer, createOrder } from '@/services/orders/order-mutations';
import { transitionOrder } from '@/services/orders/order-transitions';
import { getDashboardMetrics } from '@/services/analytics/analytics-service';
import type { AuthContext } from '@/types/auth';
import { SEED_COMPANIES, SEED_WAREHOUSES } from '../../scripts/seed-data';

function makeCtx(tenantId: string, role: 'ADMIN' | 'SALES' | 'WAREHOUSE'): AuthContext {
  return {
    tenantId,
    user: {
      id: `usr_${tenantId}_${role.toLowerCase()}`,
      email: `${role.toLowerCase()}@${tenantId}.demo`,
      name: `${role} User`,
      role,
      tenantId,
      tenantName: tenantId,
      tenantSlug: tenantId === 'cmp_meridian' ? 'meridian' : 'northstar',
      currency: 'INR',
    },
  };
}

describe('Analytics dashboard aggregations (replica set)', () => {
  let replSet: MongoMemoryReplSet;
  const adminMer = makeCtx('cmp_meridian', 'ADMIN');
  const salesMer = makeCtx('cmp_meridian', 'SALES');
  const adminNor = makeCtx('cmp_northstar', 'ADMIN');

  beforeAll(async () => {
    replSet = await MongoMemoryReplSet.create({
      replSet: { count: 1, storageEngine: 'wiredTiger' },
    });
    process.env.MONGODB_URI = replSet.getUri();
    process.env.MONGODB_DB_NAME = 'cadence_test_analytics';
    await resetMongoClientForTests();

    const db = await getDb();
    await ensureIndexes(db);
    const cols = getCollections(db);
    const now = new Date();
    await cols.companies.insertMany(
      SEED_COMPANIES.map((c) => ({ ...c, createdAt: now, updatedAt: now }))
    );
    await cols.warehouses.insertMany(
      SEED_WAREHOUSES.map((w) => ({ ...w, createdAt: now, updatedAt: now }))
    );
  });

  afterAll(async () => {
    await resetMongoClientForTests();
    await replSet.stop();
  });

  it('computes live tenant-isolated KPIs, low-stock counts, top products, and role-scoped recent orders', async () => {
    const cus = await createCustomer(salesMer, {
      name: 'Dash Store',
      contactName: 'Kiran',
      email: 'kiran@dash.demo',
      phone: '+91 9800000010',
      city: 'Mumbai',
      state: 'Maharashtra',
      gstin: '',
    });

    const pLow = await createProduct(adminMer, {
      sku: 'MER-DASH-LOW',
      name: 'Low Speaker',
      description: '',
      category: 'Audio',
      unitPrice: 20000,
      reorderLevel: 15,
      unit: 'pcs',
      initialWarehouseId: 'wh_mer_bom',
      initialStock: 10,
    });

    const draftOrd = await createOrder(salesMer, {
      customerId: cus.id,
      notes: 'Draft order',
      submitImmediately: false,
      items: [{ productId: pLow.id, warehouseId: 'wh_mer_bom', quantity: 1 }],
    });

    const bigPending = await createOrder(salesMer, {
      customerId: cus.id,
      notes: 'Big pending',
      submitImmediately: true,
      items: [{ productId: pLow.id, warehouseId: 'wh_mer_bom', quantity: 3 }],
    });

    const merAdmin = await getDashboardMetrics('cmp_meridian', 'ADMIN');
    expect(merAdmin.kpis.totalOrders).toBe(2);
    expect(merAdmin.kpis.pendingOrdersCount).toBe(1);
    expect(merAdmin.kpis.pendingAbove50kCount).toBe(1);
    expect(merAdmin.kpis.lowStockCount).toBe(1);
    expect(merAdmin.kpis.totalAvailableUnits).toBe(10);
    expect(merAdmin.recentOrders.some((o) => o.id === draftOrd.id)).toBe(true);

    // Warehouse role must NOT see Draft/Submitted in recentOrders
    const merWh = await getDashboardMetrics('cmp_meridian', 'WAREHOUSE');
    expect(merWh.recentOrders).toHaveLength(0);

    // Northstar remains completely empty (strict tenant isolation)
    const norAdmin = await getDashboardMetrics('cmp_northstar', 'ADMIN');
    expect(norAdmin.kpis.totalOrders).toBe(0);
    expect(norAdmin.kpis.totalAvailableUnits).toBe(0);

    // Approve big pending -> dashboard immediately reflects reserved stock & top product!
    await transitionOrder(adminMer, bigPending.id, {
      action: 'APPROVE',
      notes: 'Approve for fresh dashboard check',
      idempotencyKey: 'dash_approve_1',
    });

    const refreshed = await getDashboardMetrics('cmp_meridian', 'ADMIN');
    expect(refreshed.kpis.pendingOrdersCount).toBe(0);
    expect(refreshed.kpis.totalReservedUnits).toBe(3);
    expect(refreshed.kpis.totalAvailableUnits).toBe(7);
    expect(refreshed.topProducts[0]?.productId).toBe(pLow.id);
    expect(refreshed.topProducts[0]?.revenue).toBe(60_000);
    expect(adminNor.tenantId).toBe('cmp_northstar');
  });
});
