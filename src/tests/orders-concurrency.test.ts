import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { getDb, resetMongoClientForTests } from '@/lib/db/client';
import { getCollections } from '@/lib/db/collections';
import { ensureIndexes } from '@/lib/db/indexes';
import { createProduct } from '@/services/inventory/inventory-mutations';
import { createCustomer, createOrder } from '@/services/orders/order-mutations';
import { transitionOrder } from '@/services/orders/order-transitions';
import type { AuthContext } from '@/types/auth';
import { SEED_COMPANIES, SEED_WAREHOUSES } from '../../scripts/seed-data';

function makeCtx(role: 'ADMIN' | 'SALES'): AuthContext {
  return {
    tenantId: 'cmp_meridian',
    user: {
      id: `usr_conc_${role.toLowerCase()}`,
      email: `${role.toLowerCase()}@conc.demo`,
      name: `Conc ${role}`,
      role,
      tenantId: 'cmp_meridian',
      tenantName: 'Meridian',
      tenantSlug: 'meridian',
      currency: 'INR',
    },
  };
}

describe('Orders true concurrency & idempotency race tests (replica set)', () => {
  let replSet: MongoMemoryReplSet;
  const admin = makeCtx('ADMIN');
  const sales = makeCtx('SALES');
  let customerId = '';

  beforeAll(async () => {
    replSet = await MongoMemoryReplSet.create({
      replSet: { count: 1, storageEngine: 'wiredTiger' },
    });
    process.env.MONGODB_URI = replSet.getUri();
    process.env.MONGODB_DB_NAME = 'cadence_test_concurrency';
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
    const cus = await createCustomer(sales, {
      name: 'Race Store',
      contactName: 'Owner',
      email: 'race@store.demo',
      phone: '+91 9800000009',
      city: 'Mumbai',
      state: 'Maharashtra',
      gstin: '',
    });
    customerId = cus.id;
  });

  afterAll(async () => {
    await resetMongoClientForTests();
    await replSet.stop();
  });

  it('allows EXACTLY ONE of two simultaneous approvals competing for the last 10 units', async () => {
    const product = await createProduct(admin, {
      sku: 'MER-RACE-10',
      name: 'Last 10 Laptops',
      description: '',
      category: 'Computing',
      unitPrice: 75000,
      reorderLevel: 5,
      unit: 'pcs',
      initialWarehouseId: 'wh_mer_bom',
      initialStock: 10,
    });

    const ord1 = await createOrder(sales, {
      customerId,
      notes: 'Race order 1',
      submitImmediately: true,
      items: [{ productId: product.id, warehouseId: 'wh_mer_bom', quantity: 10 }],
    });
    const ord2 = await createOrder(sales, {
      customerId,
      notes: 'Race order 2',
      submitImmediately: true,
      items: [{ productId: product.id, warehouseId: 'wh_mer_bom', quantity: 10 }],
    });

    const outcomes = await Promise.allSettled([
      transitionOrder(admin, ord1.id, {
        action: 'APPROVE',
        notes: 'Simultaneous 1',
        idempotencyKey: 'race_two_1',
      }),
      transitionOrder(admin, ord2.id, {
        action: 'APPROVE',
        notes: 'Simultaneous 2',
        idempotencyKey: 'race_two_2',
      }),
    ]);

    const fulfilled = outcomes.filter((o) => o.status === 'fulfilled');
    const rejected = outcomes.filter(
      (o): o is PromiseRejectedResult => o.status === 'rejected'
    );

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(rejected[0]?.reason).toMatchObject({
      statusCode: 409,
      code: 'INSUFFICIENT_STOCK',
    });

    const db = await getDb();
    const inv = await getCollections(db).inventory.findOne({
      tenantId: 'cmp_meridian',
      productId: product.id,
      warehouseId: 'wh_mer_bom',
    });
    expect(inv?.onHand).toBe(10);
    expect(inv?.reserved).toBe(10);
    expect((inv?.onHand ?? 0) - (inv?.reserved ?? 0)).toBe(0);
  });

  it('survives 5 simultaneous competing approvals for 10 units with ZERO overselling', async () => {
    const product = await createProduct(admin, {
      sku: 'MER-RACE-5X',
      name: 'Stress Race Item',
      description: '',
      category: 'Audio',
      unitPrice: 12000,
      reorderLevel: 2,
      unit: 'pcs',
      initialWarehouseId: 'wh_mer_bom',
      initialStock: 10,
    });

    const orders = [];
    for (let i = 0; i < 5; i++) {
      orders.push(
        await createOrder(sales, {
          customerId,
          notes: `Stress ${i}`,
          submitImmediately: true,
          items: [{ productId: product.id, warehouseId: 'wh_mer_bom', quantity: 10 }],
        })
      );
    }

    const outcomes = await Promise.allSettled(
      orders.map((ord, idx) =>
        transitionOrder(admin, ord.id, {
          action: 'APPROVE',
          notes: `Concurrent approve ${idx}`,
          idempotencyKey: `stress_5x_${idx}`,
        })
      )
    );

    const fulfilled = outcomes.filter((o) => o.status === 'fulfilled');
    const rejected = outcomes.filter(
      (o): o is PromiseRejectedResult => o.status === 'rejected'
    );

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(4);
    for (const r of rejected) {
      expect(r.reason).toMatchObject({ statusCode: 409, code: 'INSUFFICIENT_STOCK' });
    }

    const db = await getDb();
    const inv = await getCollections(db).inventory.findOne({
      tenantId: 'cmp_meridian',
      productId: product.id,
      warehouseId: 'wh_mer_bom',
    });
    expect(inv?.onHand).toBe(10);
    expect(inv?.reserved).toBe(10);
    const reserveMovements = await getCollections(db).stockMovements.countDocuments({
      tenantId: 'cmp_meridian',
      productId: product.id,
      movementType: 'RESERVE',
    });
    expect(reserveMovements).toBe(1);
  });

  it('guarantees concurrent duplicate requests with SAME idempotency key create only ONE reservation', async () => {
    const product = await createProduct(admin, {
      sku: 'MER-IDEM-RACE',
      name: 'Idempotency Race SKU',
      description: '',
      category: 'Power',
      unitPrice: 2000,
      reorderLevel: 5,
      unit: 'pcs',
      initialWarehouseId: 'wh_mer_bom',
      initialStock: 20,
    });

    const ord = await createOrder(sales, {
      customerId,
      notes: 'Double click test',
      submitImmediately: true,
      items: [{ productId: product.id, warehouseId: 'wh_mer_bom', quantity: 5 }],
    });

    const outcomes = await Promise.allSettled([
      transitionOrder(admin, ord.id, { action: 'APPROVE', notes: 'click 1', idempotencyKey: 'same_double_click_key' }),
      transitionOrder(admin, ord.id, { action: 'APPROVE', notes: 'click 2', idempotencyKey: 'same_double_click_key' }),
      transitionOrder(admin, ord.id, { action: 'APPROVE', notes: 'click 3', idempotencyKey: 'same_double_click_key' }),
    ]);

    expect(outcomes.filter((o) => o.status === 'fulfilled')).toHaveLength(3);

    const db = await getDb();
    const inv = await getCollections(db).inventory.findOne({
      tenantId: 'cmp_meridian',
      productId: product.id,
      warehouseId: 'wh_mer_bom',
    });
    expect(inv?.reserved).toBe(5);
    const reserveMovements = await getCollections(db).stockMovements.countDocuments({
      tenantId: 'cmp_meridian',
      productId: product.id,
      movementType: 'RESERVE',
    });
    expect(reserveMovements).toBe(1);
  });
});
