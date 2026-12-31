import bcrypt from 'bcryptjs';
import { loadLocalEnv } from './load-env';
import { getDb, getMongoClient } from '../src/lib/db/client';
import { COLLECTION_NAMES, getCollections } from '../src/lib/db/collections';
import { ensureIndexes } from '../src/lib/db/indexes';
import { seedInventory } from './seed-inventory';
import { seedOrders } from './seed-orders';
import {
  DEMO_PASSWORD,
  SEED_COMPANIES,
  SEED_USERS,
  SEED_WAREHOUSES,
} from './seed-data';

async function resetCollections() {
  const db = await getDb();
  for (const name of Object.values(COLLECTION_NAMES)) {
    const exists = await db.listCollections({ name }, { nameOnly: true }).hasNext();
    if (exists) {
      await db.collection(name).deleteMany({});
    }
  }
  console.log('Cleared existing records (--reset flag provided).');
}

async function seedFoundation() {
  const db = await getDb();
  await ensureIndexes(db);
  const cols = getCollections(db);
  const now = new Date();
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  for (const company of SEED_COMPANIES) {
    await cols.companies.updateOne(
      { _id: company._id },
      {
        $set: {
          slug: company.slug,
          name: company.name,
          currency: company.currency,
          tagline: company.tagline,
          updatedAt: now,
        },
        $setOnInsert: { createdAt: now },
      },
      { upsert: true }
    );
  }

  for (const warehouse of SEED_WAREHOUSES) {
    await cols.warehouses.updateOne(
      { _id: warehouse._id },
      {
        $set: {
          tenantId: warehouse.tenantId,
          code: warehouse.code,
          name: warehouse.name,
          city: warehouse.city,
          state: warehouse.state,
          isActive: warehouse.isActive,
          updatedAt: now,
        },
        $setOnInsert: { createdAt: now },
      },
      { upsert: true }
    );
  }

  for (const user of SEED_USERS) {
    await cols.users.updateOne(
      { _id: user._id },
      {
        $set: {
          tenantId: user.tenantId,
          email: user.email,
          name: user.name,
          role: user.role,
          passwordHash,
          isActive: user.isActive,
          updatedAt: now,
        },
        $setOnInsert: { createdAt: now },
      },
      { upsert: true }
    );
  }

  console.log(
    `Seeded foundation on "${db.databaseName}": ${SEED_COMPANIES.length} companies, ${SEED_WAREHOUSES.length} warehouses, ${SEED_USERS.length} users.`
  );
  console.log('Demo password for all seeded accounts:', DEMO_PASSWORD);
}

async function main() {
  loadLocalEnv();
  const shouldReset = process.argv.includes('--reset');
  if (shouldReset) {
    await resetCollections();
  }
  await seedFoundation();
  const invSummary = await seedInventory(await getDb());
  console.log(
    `Inventory seed: ${invSummary.products} products, ${invSummary.inventoryRows} new warehouse rows, ${invSummary.movements} new opening movements.`
  );
  const ordSummary = await seedOrders(await getDb());
  console.log(
    `Orders seed: ${ordSummary.customers} new customers, ${ordSummary.orders} orders, ${ordSummary.events} new events, ${ordSummary.reservedMovements} new active reservations.`
  );
  const client = await getMongoClient();
  await client.close();
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
