import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { getDb, resetMongoClientForTests } from '@/lib/db/client';
import { getCollections } from '@/lib/db/collections';
import { ensureIndexes } from '@/lib/db/indexes';
import { AppError } from '@/lib/utils/errors';
import {
  adjustStock,
  createProduct,
  updateProduct,
} from '@/services/inventory/inventory-mutations';
import {
  getProductDetail,
  listProducts,
} from '@/services/inventory/inventory-queries';
import { listOrderableProducts } from '@/services/inventory/orderable-products';
import { listStockMovements } from '@/services/inventory/movement-queries';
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
      tenantSlug: tenantId,
      currency: 'INR',
    },
  };
}

describe('Inventory service integration tests (replica set)', () => {
  let replSet: MongoMemoryReplSet;
  const adminMer = makeCtx('cmp_meridian', 'ADMIN');
  const salesMer = makeCtx('cmp_meridian', 'SALES');
  const whMer = makeCtx('cmp_meridian', 'WAREHOUSE');
  const adminNor = makeCtx('cmp_northstar', 'ADMIN');

  let merProductId = '';
  let norProductId = '';

  beforeAll(async () => {
    replSet = await MongoMemoryReplSet.create({
      replSet: { count: 1, storageEngine: 'wiredTiger' },
    });
    process.env.MONGODB_URI = replSet.getUri();
    process.env.MONGODB_DB_NAME = 'cadence_test_inventory';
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

  it('creates product across all tenant warehouses with opening movement', async () => {
    const created = await createProduct(adminMer, {
      sku: 'MER-TEST-001',
      name: 'Precision Dock X1',
      description: 'Thunderbolt dock',
      category: 'Computing',
      unitPrice: 12500,
      reorderLevel: 15,
      unit: 'pcs',
      initialWarehouseId: 'wh_mer_bom',
      initialStock: 40,
    });
    merProductId = created.id;

    expect(created.sku).toBe('MER-TEST-001');
    expect(created.totalOnHand).toBe(40);
    expect(created.totalReserved).toBe(0);
    expect(created.totalAvailable).toBe(40);
    expect(created.warehouses).toHaveLength(2);
    expect(created.recentMovements).toHaveLength(1);
    expect(created.recentMovements[0]?.movementType).toBe('INITIAL');
    expect(created.recentMovements[0]?.performedByName).toBe('ADMIN User');
  });

  it('enforces SKU uniqueness per tenant while allowing same SKU in another company', async () => {
    await expect(
      createProduct(adminMer, {
        sku: 'MER-TEST-001',
        name: 'Dup SKU',
        description: '',
        category: 'Computing',
        unitPrice: 999,
        reorderLevel: 5,
        unit: 'pcs',
        initialStock: 0,
      })
    ).rejects.toMatchObject({ statusCode: 409, code: 'DUPLICATE_SKU' });

    const other = await createProduct(adminNor, {
      sku: 'MER-TEST-001',
      name: 'Northstar Same SKU',
      description: '',
      category: 'Tableware',
      unitPrice: 1500,
      reorderLevel: 10,
      unit: 'set',
      initialWarehouseId: 'wh_nor_del',
      initialStock: 10,
    });
    norProductId = other.id;
    expect(other.id).not.toBe(merProductId);
  });

  it('blocks Sales and Warehouse from mutating products or stock', async () => {
    await expect(
      createProduct(salesMer, {
        sku: 'MER-BLOCK-1',
        name: 'Blocked',
        description: '',
        category: 'Audio',
        unitPrice: 500,
        reorderLevel: 5,
        unit: 'pcs',
        initialStock: 0,
      })
    ).rejects.toBeInstanceOf(AppError);

    await expect(
      adjustStock(whMer, {
        productId: merProductId,
        warehouseId: 'wh_mer_bom',
        delta: 10,
        reason: 'Unauthorized restock',
      })
    ).rejects.toMatchObject({ statusCode: 403 });
  });

  it('prevents cross-tenant read, edit, and stock adjustment', async () => {
    expect(await getProductDetail('cmp_meridian', norProductId)).toBeNull();
    await expect(
      updateProduct(adminMer, norProductId, { unitPrice: 100 })
    ).rejects.toMatchObject({ statusCode: 404 });
    await expect(
      adjustStock(adminMer, {
        productId: merProductId,
        warehouseId: 'wh_nor_del',
        delta: 5,
        reason: 'Cross-tenant warehouse test',
      })
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it('adjusts stock atomically and prevents dropping below reserved or zero', async () => {
    const restock = await adjustStock(adminMer, {
      productId: merProductId,
      warehouseId: 'wh_mer_bom',
      delta: 10,
      reason: 'Supplier GRN-100',
    });
    expect(restock.onHand).toBe(50);

    // Simulate 35 units reserved in inventory
    const db = await getDb();
    await getCollections(db).inventory.updateOne(
      { tenantId: 'cmp_meridian', productId: merProductId, warehouseId: 'wh_mer_bom' },
      { $set: { reserved: 35 } }
    );

    const beforeMovements = await listStockMovements('cmp_meridian', {
      productId: merProductId,
      warehouseId: '',
      movementType: 'all',
      page: 1,
      pageSize: 50,
    });

    // Attempting -20 when only 15 unreserved (50 - 35) exist must fail cleanly
    await expect(
      adjustStock(adminMer, {
        productId: merProductId,
        warehouseId: 'wh_mer_bom',
        delta: -20,
        reason: 'Over-deduction writeoff',
      })
    ).rejects.toMatchObject({ statusCode: 409, code: 'INSUFFICIENT_STOCK' });

    const afterFailedMovements = await listStockMovements('cmp_meridian', {
      productId: merProductId,
      warehouseId: '',
      movementType: 'all',
      page: 1,
      pageSize: 50,
    });
    expect(afterFailedMovements.total).toBe(beforeMovements.total);

    // Valid -10 leaves 40 onHand, 35 reserved, 5 available (low stock <= 15 reorder)
    const deducted = await adjustStock(adminMer, {
      productId: merProductId,
      warehouseId: 'wh_mer_bom',
      delta: -10,
      reason: 'Damaged carton write-off',
    });
    expect(deducted.onHand).toBe(40);
    expect(deducted.available).toBe(5);
  });

  it('supports server-side search, filters, low-stock detection, and pagination', async () => {
    const searchRes = await listProducts('cmp_meridian', {
      search: 'MER-TEST',
      category: '',
      warehouseId: '',
      stockStatus: 'low',
      sortBy: 'sku',
      sortDir: 'asc',
      page: 1,
      pageSize: 10,
    });
    expect(searchRes.total).toBe(1);
    expect(searchRes.items[0]?.stockHealth).toBe('low');
    expect(searchRes.items[0]?.totalAvailable).toBe(5);
    expect(searchRes.items[0]?.totalReserved).toBe(35);

    const outOfPage = await listProducts('cmp_meridian', {
      search: '',
      category: '',
      warehouseId: '',
      stockStatus: 'all',
      sortBy: 'sku',
      sortDir: 'asc',
      page: 5,
      pageSize: 10,
    });
    expect(outOfPage.items).toHaveLength(0);
    expect(outOfPage.total).toBe(1);

    const attentionRes = await listProducts('cmp_meridian', {
      search: '',
      category: '',
      warehouseId: '',
      stockStatus: 'attention',
      sortBy: 'sku',
      sortDir: 'asc',
      page: 1,
      pageSize: 10,
    });
    expect(attentionRes.total).toBe(1);

    const orderable = await listOrderableProducts('cmp_meridian');
    expect(orderable).toHaveLength(1);
    expect(orderable[0]?.sku).toBe('MER-TEST-001');
    expect(orderable[0]?.stockByWarehouse.wh_mer_bom).toBe(5);
  });
});
