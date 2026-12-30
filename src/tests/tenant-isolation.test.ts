import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import bcrypt from 'bcryptjs';
import {
  checkTransactionSupport,
  getDb,
  resetMongoClientForTests,
} from '@/lib/db/client';
import { getCollections } from '@/lib/db/collections';
import { ensureIndexes } from '@/lib/db/indexes';
import {
  assertTenantId,
  getTenantOverview,
  getTenantWarehouseById,
  listTenantWarehouses,
} from '@/lib/dal/tenant';
import {
  SEED_COMPANIES,
  SEED_USERS,
  SEED_WAREHOUSES,
} from '../../scripts/seed-data';

describe('Multi-tenancy, indexes, and replica-set transactions', () => {
  let replSet: MongoMemoryReplSet;

  beforeAll(async () => {
    replSet = await MongoMemoryReplSet.create({
      replSet: { count: 1, storageEngine: 'wiredTiger' },
    });
    process.env.MONGODB_URI = replSet.getUri();
    process.env.MONGODB_DB_NAME = 'cadence_test_cp1';
    await resetMongoClientForTests();

    const db = await getDb();
    await ensureIndexes(db);
    const cols = getCollections(db);
    const now = new Date();
    const passwordHash = await bcrypt.hash('TestPass@123', 8);

    await cols.companies.insertMany(
      SEED_COMPANIES.map((c) => ({ ...c, createdAt: now, updatedAt: now }))
    );
    await cols.warehouses.insertMany(
      SEED_WAREHOUSES.map((w) => ({ ...w, createdAt: now, updatedAt: now }))
    );
    await cols.users.insertMany(
      SEED_USERS.map((u) => ({
        ...u,
        passwordHash,
        createdAt: now,
        updatedAt: now,
      }))
    );
  });

  afterAll(async () => {
    await resetMongoClientForTests();
    await replSet.stop();
  });

  it('confirms replica-set transaction support is active', async () => {
    const status = await checkTransactionSupport();
    expect(status.connected).toBe(true);
    expect(status.supportsTransactions).toBe(true);
  });

  it('rejects empty tenantId in DAL guard', () => {
    expect(() => assertTenantId('   ')).toThrow();
  });

  it('isolates warehouse queries strictly per tenant', async () => {
    const meridianWh = await listTenantWarehouses('cmp_meridian');
    const northstarWh = await listTenantWarehouses('cmp_northstar');

    expect(meridianWh.map((w) => w.code).sort()).toEqual(['BLR-01', 'BOM-01']);
    expect(northstarWh.map((w) => w.code).sort()).toEqual(['DEL-01', 'PNQ-01']);

    // Cross-tenant lookup by exact known ID must return null.
    const leaked = await getTenantWarehouseById('cmp_meridian', 'wh_nor_del');
    expect(leaked).toBeNull();

    const valid = await getTenantWarehouseById('cmp_northstar', 'wh_nor_del');
    expect(valid?.code).toBe('DEL-01');
  });

  it('scopes tenant overview counts strictly to authenticated company', async () => {
    const overviewA = await getTenantOverview('cmp_meridian');
    const overviewB = await getTenantOverview('cmp_northstar');

    expect(overviewA.company.slug).toBe('meridian');
    expect(overviewA.counts.warehouses).toBe(2);
    expect(overviewA.counts.teamMembers).toBe(3);

    expect(overviewB.company.slug).toBe('northstar');
    expect(overviewB.counts.warehouses).toBe(2);
    expect(overviewB.counts.teamMembers).toBe(3);
  });

  it('enforces unique email and tenant-scoped warehouse code indexes', async () => {
    const db = await getDb();
    const cols = getCollections(db);
    const now = new Date();

    await expect(
      cols.users.insertOne({
        _id: 'usr_dup',
        tenantId: 'cmp_northstar',
        email: 'admin@meridian.demo',
        name: 'Dup User',
        role: 'ADMIN',
        passwordHash: 'x',
        isActive: true,
        createdAt: now,
        updatedAt: now,
      })
    ).rejects.toThrow();

    await expect(
      cols.warehouses.insertOne({
        _id: 'wh_dup',
        tenantId: 'cmp_meridian',
        code: 'BOM-01',
        name: 'Dup Hub',
        city: 'Mumbai',
        state: 'MH',
        isActive: true,
        createdAt: now,
        updatedAt: now,
      })
    ).rejects.toThrow();
  });
});
