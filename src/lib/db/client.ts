import { MongoClient, type Db } from 'mongodb';

const DEFAULT_DB_NAME = 'cadence';

declare global {
  var __cadenceMongoClientPromise: Promise<MongoClient> | undefined;
  var __cadenceMongoUri: string | undefined;
}

export function getMongoUri(): string {
  const uri = process.env.MONGODB_URI;
  if (!uri || uri.trim().length === 0) {
    throw new Error(
      'MONGODB_URI is not configured. Copy .env.example to .env.local and set MONGODB_URI.'
    );
  }
  return uri;
}

export function getDbName(): string {
  return process.env.MONGODB_DB_NAME?.trim() || DEFAULT_DB_NAME;
}

export function getMongoClient(): Promise<MongoClient> {
  const uri = getMongoUri();

  if (global.__cadenceMongoClientPromise && global.__cadenceMongoUri === uri) {
    return global.__cadenceMongoClientPromise;
  }

  const client = new MongoClient(uri, {
    maxPoolSize: 10,
    minPoolSize: 0,
    serverSelectionTimeoutMS: 8000,
  });

  const promise = client.connect();
  global.__cadenceMongoUri = uri;
  global.__cadenceMongoClientPromise = promise;
  return promise;
}

export async function getDb(): Promise<Db> {
  const client = await getMongoClient();
  return client.db(getDbName());
}

export async function resetMongoClientForTests(): Promise<void> {
  if (global.__cadenceMongoClientPromise) {
    const client = await global.__cadenceMongoClientPromise.catch(() => null);
    if (client) {
      await client.close();
    }
  }
  global.__cadenceMongoClientPromise = undefined;
  global.__cadenceMongoUri = undefined;
}

export async function checkTransactionSupport(): Promise<{
  connected: boolean;
  supportsTransactions: boolean;
  topology: string;
}> {
  const client = await getMongoClient();
  const admin = client.db('admin');
  const hello = await admin.command({ hello: 1 });
  const isReplicaSet = Boolean(hello.setName);
  const isMongos = hello.msg === 'isdbgrid';
  return {
    connected: true,
    supportsTransactions: isReplicaSet || isMongos,
    topology: isReplicaSet
      ? `replicaSet:${String(hello.setName)}`
      : isMongos
        ? 'sharded'
        : 'standalone',
  };
}
