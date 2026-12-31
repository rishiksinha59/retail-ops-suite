import 'server-only';

interface ModelCatalogCache {
  checkedAt: number;
  freeIds: Set<string>;
}

const CACHE_TTL_MS = 10 * 60 * 1000;
let catalogCache: ModelCatalogCache | null = null;

export function isFreeModelIdentifier(modelId: string): boolean {
  const normalized = modelId.trim();
  return normalized === 'openrouter/free' || normalized.endsWith(':free');
}

export function getConfiguredModelId(): string {
  return (process.env.OPENROUTER_MODEL ?? 'openrouter/free').trim() || 'openrouter/free';
}

export async function verifyFreeModelPricing(modelId: string): Promise<{
  allowed: boolean;
  reason?: string;
}> {
  if (!isFreeModelIdentifier(modelId)) {
    return {
      allowed: false,
      reason: `Blocked non-free model "${modelId}". Only "openrouter/free" or ":free" models are permitted.`,
    };
  }

  if (modelId === 'openrouter/free') {
    return { allowed: true };
  }

  const now = Date.now();
  if (!catalogCache || now - catalogCache.checkedAt > CACHE_TTL_MS) {
    try {
      const res = await fetch('https://openrouter.ai/api/v1/models', {
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) {
        return {
          allowed: false,
          reason: `Could not verify OpenRouter pricing catalog (HTTP ${res.status}).`,
        };
      }
      const json = (await res.json()) as {
        data?: Array<{ id?: string; pricing?: { prompt?: string; completion?: string } }>;
      };
      const freeIds = new Set<string>();
      for (const model of json.data ?? []) {
        const promptZero = Number(model.pricing?.prompt ?? '1') === 0;
        const completionZero = Number(model.pricing?.completion ?? '1') === 0;
        if (model.id && promptZero && completionZero) {
          freeIds.add(model.id);
        }
      }
      catalogCache = { checkedAt: now, freeIds };
    } catch {
      return {
        allowed: false,
        reason: 'Unable to reach OpenRouter pricing catalog to verify zero cost.',
      };
    }
  }

  if (!catalogCache.freeIds.has(modelId)) {
    return {
      allowed: false,
      reason: `Model "${modelId}" was not verified as zero-cost in OpenRouter catalog.`,
    };
  }

  return { allowed: true };
}
