import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { getDb, resetMongoClientForTests } from '@/lib/db/client';
import { getCollections } from '@/lib/db/collections';
import { ensureIndexes } from '@/lib/db/indexes';
import { createProduct } from '@/services/inventory/inventory-mutations';
import { createCustomer, createOrder } from '@/services/orders/order-mutations';
import { getOrderDetail } from '@/services/orders/order-queries';
import { transitionOrder } from '@/services/orders/order-transitions';
import type { AuthContext } from '@/types/auth';
import { SEED_COMPANIES, SEED_WAREHOUSES } from '../../scripts/seed-data';

function makeCtx(tenantId: string, role: 'ADMIN' | 'SALES' | 'WAREHOUSE'): AuthContext {
  return {
    tenantId,
    user: {
      id: `usr_${tenantId}_${role.toLowerCase()}`,
      email: `${role.toLowerCase()}@${tenantId}.demo`,
      name: `${role} ${tenantId}`,
      role,
      tenantId,
      tenantName: tenantId,
      tenantSlug: tenantId === 'cmp_meridian' ? 'meridian' : 'northstar',
      currency: 'INR',
    },
  };
}

describe('Orders rollback, cancellation, RBAC & cross-tenant guards (replica set)', () => {
  let replSet: MongoMemoryReplSet;
  const adminMer = makeCtx('cmp_meridian', 'ADMIN');
  const salesMer = makeCtx('cmp_meridian', 'SALES');
  const whMer = makeCtx('cmp_meridian', 'WAREHOUSE');
  const adminNor = makeCtx('cmp_northstar', 'ADMIN');

  let customerId = '';
  let prodAId = '';
  let prodBId = '';

  beforeAll(async () => {
    replSet = await MongoMemoryReplSet.create({
      replSet: { count: 1, storageEngine: 'wiredTiger' },
    });
    process.env.MONGODB_URI = replSet.getUri();
    process.env.MONGODB_DB_NAME = 'cadence_test_orders_guards';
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

    const cus = await createCustomer(salesMer, {
      name: 'Shield Retail',
      contactName: 'Dev',
      email: 'dev@shield.demo',
      phone: '+91 9800000002',
      city: 'Mumbai',
      state: 'Maharashtra',
      gstin: '',
    });
    customerId = cus.id;

    prodAId = (
      await createProduct(adminMer, {
        sku: 'MER-GRD-A',
        name: 'Item A',
        description: '',
        category: 'Computing',
        unitPrice: 10000,
        reorderLevel: 5,
        unit: 'pcs',
        initialWarehouseId: 'wh_mer_bom',
        initialStock: 50,
      })
    ).id;

    prodBId = (
      await createProduct(adminMer, {
        sku: 'MER-GRD-B',
        name: 'Item B',
        description: '',
        category: 'Computing',
        unitPrice: 2000,
        reorderLevel: 2,
        unit: 'pcs',
        initialWarehouseId: 'wh_mer_bom',
        initialStock: 3,
      })
    ).id;
  });

  afterAll(async () => {
    await resetMongoClientForTests();
    await replSet.stop();
  });

  async function getInv(productId: string) {
    const db = await getDb();
    const doc = await getCollections(db).inventory.findOne({
      tenantId: 'cmp_meridian',
      productId,
      warehouseId: 'wh_mer_bom',
    });
    return {
      onHand: doc?.onHand ?? 0,
      reserved: doc?.reserved ?? 0,
      available: (doc?.onHand ?? 0) - (doc?.reserved ?? 0),
    };
  }

  it('releases reserved stock when cancelling APPROVED or PACKED orders', async () => {
    const before = await getInv(prodAId);

    const ord1 = await createOrder(salesMer, {
      customerId,
      notes: 'Cancel approved',
      submitImmediately: true,
      items: [{ productId: prodAId, warehouseId: 'wh_mer_bom', quantity: 10 }],
    });
    await transitionOrder(adminMer, ord1.id, { action: 'APPROVE', notes: '', idempotencyKey: 'g_ca_app' });
    expect((await getInv(prodAId)).reserved).toBe(before.reserved + 10);

    await transitionOrder(adminMer, ord1.id, { action: 'CANCEL', notes: 'Buyer cancelled', idempotencyKey: 'g_ca_can' });
    expect(await getInv(prodAId)).toEqual(before);

    const ord2 = await createOrder(salesMer, {
      customerId,
      notes: 'Cancel packed',
      submitImmediately: true,
      items: [{ productId: prodAId, warehouseId: 'wh_mer_bom', quantity: 7 }],
    });
    await transitionOrder(adminMer, ord2.id, { action: 'APPROVE', notes: '', idempotencyKey: 'g_cp_app' });
    await transitionOrder(whMer, ord2.id, { action: 'PACK', notes: '', idempotencyKey: 'g_cp_pack' });
    await transitionOrder(adminMer, ord2.id, { action: 'CANCEL', notes: 'Hold ship', idempotencyKey: 'g_cp_can' });
    expect(await getInv(prodAId)).toEqual(before);
  });

  it('rolls back partial multi-item reservation and leaves ZERO orphan stock history', async () => {
    const invABefore = await getInv(prodAId);
    const invBBefore = await getInv(prodBId);
    const db = await getDb();
    const movBefore = await getCollections(db).stockMovements.countDocuments({ tenantId: 'cmp_meridian' });

    const ord = await createOrder(salesMer, {
      customerId,
      notes: 'Rollback test',
      submitImmediately: true,
      items: [
        { productId: prodAId, warehouseId: 'wh_mer_bom', quantity: 5 },
        { productId: prodBId, warehouseId: 'wh_mer_bom', quantity: 10 },
      ],
    });

    await expect(
      transitionOrder(adminMer, ord.id, {
        action: 'APPROVE',
        notes: 'Must roll back',
        idempotencyKey: 'g_rollback_1',
      })
    ).rejects.toMatchObject({ statusCode: 409, code: 'INSUFFICIENT_STOCK' });

    expect(await getInv(prodAId)).toEqual(invABefore);
    expect(await getInv(prodBId)).toEqual(invBBefore);
    expect(await getCollections(db).stockMovements.countDocuments({ tenantId: 'cmp_meridian' })).toBe(movBefore);
    expect((await getOrderDetail('cmp_meridian', 'ADMIN', ord.id))?.status).toBe('SUBMITTED');
  });

  it('blocks cross-tenant approvals and unauthorized role transitions', async () => {
    const ord = await createOrder(salesMer, {
      customerId,
      notes: 'RBAC check',
      submitImmediately: true,
      items: [{ productId: prodAId, warehouseId: 'wh_mer_bom', quantity: 1 }],
    });

    await expect(
      transitionOrder(adminNor, ord.id, { action: 'APPROVE', notes: '', idempotencyKey: 'g_cross_1' })
    ).rejects.toMatchObject({ statusCode: 404, code: 'ORDER_NOT_FOUND' });

    await expect(
      transitionOrder(salesMer, ord.id, { action: 'APPROVE', notes: '', idempotencyKey: 'g_sales_app' })
    ).rejects.toMatchObject({ statusCode: 403 });
    await expect(
      transitionOrder(whMer, ord.id, { action: 'APPROVE', notes: '', idempotencyKey: 'g_wh_app' })
    ).rejects.toMatchObject({ statusCode: 403 });
    await expect(
      transitionOrder(salesMer, ord.id, { action: 'DISPATCH', notes: '', idempotencyKey: 'g_sales_disp' })
    ).rejects.toMatchObject({ statusCode: 403 });
  });
});
