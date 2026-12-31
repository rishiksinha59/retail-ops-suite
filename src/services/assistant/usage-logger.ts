import 'server-only';
import { randomUUID } from 'node:crypto';
import { getDb } from '@/lib/db/client';
import { getCollections } from '@/lib/db/collections';
import type { AuthContext } from '@/types/auth';
import type { AssistantUsageRecord } from '@/types/assistant';

export interface LogAiUsageInput {
  ctx: AuthContext;
  requestId: string;
  mode: 'openrouter' | 'fallback';
  selectedModel: string;
  intent: string;
  promptTokens: number | null;
  completionTokens: number | null;
  totalTokens: number | null;
  status: 'SUCCESS' | 'FALLBACK' | 'RATE_LIMITED' | 'ERROR';
  durationMs: number;
  errorMessage?: string;
}

export async function logAiUsage(input: LogAiUsageInput): Promise<void> {
  const cols = getCollections(await getDb());
  await cols.aiUsageLogs.insertOne({
    _id: `aiu_${randomUUID().replaceAll('-', '').slice(0, 12)}`,
    tenantId: input.ctx.tenantId,
    userId: input.ctx.user.id,
    requestId: input.requestId,
    mode: input.mode,
    selectedModel: input.selectedModel,
    intent: input.intent,
    promptTokens: input.promptTokens,
    completionTokens: input.completionTokens,
    totalTokens: input.totalTokens,
    status: input.status,
    durationMs: Math.round(input.durationMs),
    ...(input.errorMessage ? { errorMessage: input.errorMessage.slice(0, 280) } : {}),
    createdAt: new Date(),
  });
}

export async function listAiUsageLogs(
  ctx: AuthContext,
  limit = 15
): Promise<AssistantUsageRecord[]> {
  const cols = getCollections(await getDb());
  const filter =
    ctx.user.role === 'ADMIN'
      ? { tenantId: ctx.tenantId }
      : { tenantId: ctx.tenantId, userId: ctx.user.id };

  const docs = await cols.aiUsageLogs
    .find(filter, {
      projection: {
        _id: 1,
        requestId: 1,
        mode: 1,
        selectedModel: 1,
        intent: 1,
        promptTokens: 1,
        completionTokens: 1,
        totalTokens: 1,
        status: 1,
        durationMs: 1,
        createdAt: 1,
      },
    })
    .sort({ createdAt: -1 })
    .limit(limit)
    .toArray();

  return docs.map((d) => ({
    id: d._id,
    requestId: d.requestId,
    mode: d.mode,
    selectedModel: d.selectedModel,
    intent: d.intent,
    promptTokens: d.promptTokens,
    completionTokens: d.completionTokens,
    totalTokens: d.totalTokens,
    status: d.status,
    durationMs: d.durationMs,
    createdAt: d.createdAt.toISOString(),
  }));
}
