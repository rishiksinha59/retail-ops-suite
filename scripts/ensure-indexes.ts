import { loadLocalEnv } from './load-env';
import { getDb, getMongoClient } from '../src/lib/db/client';
import { ensureIndexes } from '../src/lib/db/indexes';

async function main() {
  loadLocalEnv();
  const db = await getDb();
  await ensureIndexes(db);
  console.log(`Indexes verified on database "${db.databaseName}".`);
  const client = await getMongoClient();
  await client.close();
}

main().catch((err) => {
  console.error('Failed to ensure indexes:', err);
  process.exit(1);
});
