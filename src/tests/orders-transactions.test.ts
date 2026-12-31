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

describe('Orders full lifecycle & idempotency (replica set)', () => {
  let replSet: MongoMemoryReplSet;
  const adminMer = makeCtx('cmp_meridian', 'ADMIN');
  const salesMer = makeCtx('cmp_meridian', 'SALES');
  const whMer = makeCtx('cmp_meridian', 'WAREHOUSE');

  let customerId = '';
  let prodAId = '';

  beforeAll(async () => {
    replSet = await MongoMemoryReplSet.create({
      replSet: { count: 1, storageEngine: 'wiredTiger' },
    });
    process.env.MONGODB_URI = replSet.getUri();
    process.env.MONGODB_DB_NAME = 'cadence_test_orders_lifecycle';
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
      name: 'Apex Retail',
      contactName: 'Ravi',
      email: 'ravi@apex.demo',
      phone: '+91 9800000001',
      city: 'Mumbai',
      state: 'Maharashtra',
      gstin: '',
    });
    customerId = cus.id;

    const pA = await createProduct(adminMer, {
      sku: 'MER-ORD-A',
      name: 'Laptop A',
      description: '',
      category: 'Computing',
      unitPrice: 50000,
      reorderLevel: 5,
      unit: 'pcs',
      initialWarehouseId: 'wh_mer_bom',
      initialStock: 100,
    });
    prodAId = pA.id;
  });

  afterAll(async () => {
    await resetMongoClientForTests();
    await replSet.stop();
  });

  async function getInv(productId: string, warehouseId = 'wh_mer_bom') {
    const db = await getDb();
    const doc = await getCollections(db).inventory.findOne({
      tenantId: 'cmp_meridian',
      productId,
      warehouseId,
    });
    return {
      onHand: doc?.onHand ?? 0,
      reserved: doc?.reserved ?? 0,
      available: (doc?.onHand ?? 0) - (doc?.reserved ?? 0),
    };
  }

  it('runs Draft -> Submitted -> Approved -> Packed -> Dispatched -> Delivered with exact stock math', async () => {
    const ord = await createOrder(salesMer, {
      customerId,
      notes: 'Lifecycle test',
      submitImmediately: false,
      items: [{ productId: prodAId, warehouseId: 'wh_mer_bom', quantity: 20 }],
    });
    expect(ord.status).toBe('DRAFT');
    expect(ord.totalAmount).toBe(1_000_000);
    expect(await getInv(prodAId)).toEqual({ onHand: 100, reserved: 0, available: 100 });

    await transitionOrder(salesMer, ord.id, {
      action: 'SUBMIT',
      notes: 'Submit',
      idempotencyKey: 'idem_submit_1',
    });
    expect(await getInv(prodAId)).toEqual({ onHand: 100, reserved: 0, available: 100 });

    await transitionOrder(adminMer, ord.id, {
      action: 'APPROVE',
      notes: 'Approve',
      idempotencyKey: 'idem_approve_1',
    });
    expect(await getInv(prodAId)).toEqual({ onHand: 100, reserved: 20, available: 80 });

    const replay = await transitionOrder(adminMer, ord.id, {
      action: 'APPROVE',
      notes: 'Retry',
      idempotencyKey: 'idem_approve_1',
    });
    expect(replay.replayed).toBe(true);
    expect(await getInv(prodAId)).toEqual({ onHand: 100, reserved: 20, available: 80 });

    await expect(
      transitionOrder(adminMer, ord.id, {
        action: 'APPROVE',
        notes: 'Double click diff key',
        idempotencyKey: 'idem_approve_1_dup',
      })
    ).rejects.toMatchObject({ statusCode: 409, code: 'INVALID_ORDER_TRANSITION' });

    await transitionOrder(whMer, ord.id, {
      action: 'PACK',
      notes: 'Packed',
      idempotencyKey: 'idem_pack_1',
    });
    expect(await getInv(prodAId)).toEqual({ onHand: 100, reserved: 20, available: 80 });

    await transitionOrder(whMer, ord.id, {
      action: 'DISPATCH',
      notes: 'Shipped',
      idempotencyKey: 'idem_dispatch_1',
    });
    expect(await getInv(prodAId)).toEqual({ onHand: 80, reserved: 0, available: 80 });

    const replayDispatch = await transitionOrder(whMer, ord.id, {
      action: 'DISPATCH',
      notes: 'Retry dispatch',
      idempotencyKey: 'idem_dispatch_1',
    });
    expect(replayDispatch.replayed).toBe(true);
    await expect(
      transitionOrder(whMer, ord.id, {
        action: 'DISPATCH',
        notes: 'Second key dispatch',
        idempotencyKey: 'idem_dispatch_1_dup',
      })
    ).rejects.toMatchObject({ statusCode: 409 });
    expect(await getInv(prodAId)).toEqual({ onHand: 80, reserved: 0, available: 80 });

    const delivered = await transitionOrder(whMer, ord.id, {
      action: 'DELIVER',
      notes: 'POD signed',
      idempotencyKey: 'idem_deliver_1',
    });
    expect(delivered.newStatus).toBe('DELIVERED');

    const detail = await getOrderDetail('cmp_meridian', 'ADMIN', ord.id);
    expect(detail?.events.map((e) => e.newStatus)).toEqual([
      'DRAFT', 'SUBMITTED', 'APPROVED', 'PACKED', 'DISPATCHED', 'DELIVERED',
    ]);
    expect(detail?.stockMovements.map((m) => m.movementType)).toEqual([
      'RESERVE', 'DISPATCH',
    ]);
  });

  it('rejects order without reserving stock and prevents dispatching rejected orders', async () => {
    const before = await getInv(prodAId);
    const ord = await createOrder(salesMer, {
      customerId,
      notes: 'To reject',
      submitImmediately: true,
      items: [{ productId: prodAId, warehouseId: 'wh_mer_bom', quantity: 5 }],
    });

    await transitionOrder(adminMer, ord.id, {
      action: 'REJECT',
      notes: 'Credit hold',
      idempotencyKey: 'idem_reject_1',
    });
    expect(await getInv(prodAId)).toEqual(before);

    await expect(
      transitionOrder(whMer, ord.id, {
        action: 'DISPATCH',
        notes: 'Invalid dispatch',
        idempotencyKey: 'idem_bad_disp_1',
      })
    ).rejects.toMatchObject({ statusCode: 409, code: 'INVALID_ORDER_TRANSITION' });
  });
});
