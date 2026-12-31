import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { getDb, resetMongoClientForTests } from '@/lib/db/client';
import { getCollections } from '@/lib/db/collections';
import { ensureIndexes } from '@/lib/db/indexes';
import { createProduct } from '@/services/inventory/inventory-mutations';
import { createCustomer, createOrder } from '@/services/orders/order-mutations';
import {
  classifyIntent,
  executeGroundedIntent,
} from '@/services/assistant/analytics-intent';
import {
  isFreeModelIdentifier,
  verifyFreeModelPricing,
} from '@/services/assistant/model-policy';
import { streamFromOpenRouter } from '@/services/assistant/openrouter-stream';
import { listAiUsageLogs, logAiUsage } from '@/services/assistant/usage-logger';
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

describe('AI Assistant policy, intents, grounding & usage logs (replica set)', () => {
  let replSet: MongoMemoryReplSet;
  const adminMer = makeCtx('cmp_meridian', 'ADMIN');
  const salesMer = makeCtx('cmp_meridian', 'SALES');
  const whMer = makeCtx('cmp_meridian', 'WAREHOUSE');
  const adminNor = makeCtx('cmp_northstar', 'ADMIN');

  beforeAll(async () => {
    replSet = await MongoMemoryReplSet.create({
      replSet: { count: 1, storageEngine: 'wiredTiger' },
    });
    process.env.MONGODB_URI = replSet.getUri();
    process.env.MONGODB_DB_NAME = 'cadence_test_assistant';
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

  it('strictly blocks paid OpenRouter models', async () => {
    expect(isFreeModelIdentifier('openrouter/free')).toBe(true);
    expect(isFreeModelIdentifier('meta-llama/llama-3.3-70b-instruct:free')).toBe(true);
    expect(isFreeModelIdentifier('openai/gpt-4o')).toBe(false);
    expect(isFreeModelIdentifier('anthropic/claude-sonnet-4')).toBe(false);

    const paidCheck = await verifyFreeModelPricing('openai/gpt-4o');
    expect(paidCheck.allowed).toBe(false);
    const autoFree = await verifyFreeModelPricing('openrouter/free');
    expect(autoFree.allowed).toBe(true);
  });

  it('classifies supported business intents and parses currency thresholds', () => {
    expect(classifyIntent('Which products will run out first?').intent).toBe('STOCKOUT_RISK');
    expect(classifyIntent('Show pending orders above 50,000')).toEqual({
      intent: 'PENDING_ABOVE',
      threshold: 50000,
    });
    expect(classifyIntent('Show stock across warehouses').intent).toBe('WAREHOUSE_STOCK');
    expect(classifyIntent('Tell me a joke about cats').intent).toBe('UNSUPPORTED');
  });

  it('enforces tenant isolation & Warehouse RBAC inside grounded queries', async () => {
    const cus = await createCustomer(salesMer, {
      name: 'AI Test Store',
      contactName: 'Ria',
      email: 'ria@aitest.demo',
      phone: '+91 9800000012',
      city: 'Mumbai',
      state: 'Maharashtra',
      gstin: '',
    });
    const prod = await createProduct(adminMer, {
      sku: 'MER-AI-001',
      name: 'AI Soundbar',
      description: '',
      category: 'Audio',
      unitPrice: 30000,
      reorderLevel: 10,
      unit: 'pcs',
      initialWarehouseId: 'wh_mer_bom',
      initialStock: 4,
    });
    await createOrder(salesMer, {
      customerId: cus.id,
      notes: 'Big pending',
      submitImmediately: true,
      items: [{ productId: prod.id, warehouseId: 'wh_mer_bom', quantity: 2 }],
    });

    const merPending = await executeGroundedIntent(adminMer, 'Show pending orders above 50,000');
    expect(merPending.table?.rows).toHaveLength(1);

    // Warehouse cannot view Submitted pending orders above 50k
    const whPending = await executeGroundedIntent(whMer, 'Show pending orders above 50,000');
    expect(whPending.table).toBeNull();
    expect(whPending.restricted).toBe(true);
    expect(whPending.groundedSummary).toContain('restricted');

    // Northstar sees zero Meridian orders
    const norPending = await executeGroundedIntent(adminNor, 'Show pending orders above 50,000');
    expect(norPending.table).toBeNull();
  });

  it('logs AI usage per request and scopes visibility (Admin all, Sales own)', async () => {
    await logAiUsage({
      ctx: salesMer,
      requestId: 'req_1',
      mode: 'fallback',
      selectedModel: 'deterministic-db-fallback',
      intent: 'LOW_STOCK',
      promptTokens: null,
      completionTokens: null,
      totalTokens: null,
      status: 'FALLBACK',
      durationMs: 24,
    });
    await logAiUsage({
      ctx: adminMer,
      requestId: 'req_2',
      mode: 'openrouter',
      selectedModel: 'openrouter/free',
      intent: 'WAREHOUSE_STOCK',
      promptTokens: 120,
      completionTokens: 45,
      totalTokens: 165,
      status: 'SUCCESS',
      durationMs: 410,
    });

    expect((await listAiUsageLogs(adminMer)).length).toBe(2);
    expect((await listAiUsageLogs(salesMer)).length).toBe(1);
    expect((await listAiUsageLogs(adminNor)).length).toBe(0);
  });

  it('throws cleanly on inline SSE error payloads from OpenRouter', async () => {
    const sseBody = (payload: Record<string, unknown>) =>
      new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(
            new TextEncoder().encode(`data: ${JSON.stringify(payload)}\n\n`)
          );
          controller.close();
        },
      });

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce(
        new Response(sseBody({ error: { code: 429, message: 'Upstream throttled' } }), {
          status: 200,
          headers: { 'Content-Type': 'text/event-stream' },
        })
      ).mockResolvedValueOnce(
        new Response(sseBody({ error: { code: 500, message: 'Provider exploded' } }), {
          status: 200,
          headers: { 'Content-Type': 'text/event-stream' },
        })
      )
    );

    try {
      await expect(
        streamFromOpenRouter({
          apiKey: 'sk-test-only',
          model: 'openrouter/free',
          systemPrompt: 'sys',
          userPrompt: 'hi',
          onDelta: () => {},
        })
      ).rejects.toMatchObject({ name: 'RateLimitError', message: 'Upstream throttled' });

      await expect(
        streamFromOpenRouter({
          apiKey: 'sk-test-only',
          model: 'openrouter/free',
          systemPrompt: 'sys',
          userPrompt: 'hi',
          onDelta: () => {},
        })
      ).rejects.toMatchObject({ message: 'Provider exploded' });
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
