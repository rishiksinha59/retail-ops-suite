import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { requireAuthContext } from '@/lib/auth/session';
import { jsonError } from '@/lib/utils/http';
import { AppError } from '@/lib/utils/errors';
import { executeGroundedIntent } from '@/services/assistant/analytics-intent';
import {
  getConfiguredModelId,
  verifyFreeModelPricing,
} from '@/services/assistant/model-policy';
import { streamFromOpenRouter } from '@/services/assistant/openrouter-stream';
import { logAiUsage } from '@/services/assistant/usage-logger';

const chatBodySchema = z.object({
  message: z.string().trim().min(2, 'Enter a question.').max(400),
});

function formatSse(type: string, payload: Record<string, unknown>): Uint8Array {
  return new TextEncoder().encode(`data: ${JSON.stringify({ type, payload })}\n\n`);
}

export async function POST(request: Request) {
  try {
    const ctx = await requireAuthContext('assistant:query');
    const body: unknown = await request.json().catch(() => null);
    const parsed = chatBodySchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError('Please enter a valid question (2–400 chars).', 400, 'VALIDATION_ERROR');
    }

    const requestId = `req_${randomUUID().replaceAll('-', '').slice(0, 12)}`;
    const startedAt = Date.now();
    const grounded = await executeGroundedIntent(ctx, parsed.data.message);
    const apiKey = process.env.OPENROUTER_API_KEY?.trim() || '';
    const configuredModel = getConfiguredModelId();

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const send = (type: string, payload: Record<string, unknown>) => {
          controller.enqueue(formatSse(type, payload));
        };

        let mode: 'openrouter' | 'fallback' = 'fallback';
        let status: 'SUCCESS' | 'FALLBACK' | 'RATE_LIMITED' | 'ERROR' = 'FALLBACK';
        let selectedModel = 'deterministic-db-fallback';
        let promptTokens: number | null = null;
        let completionTokens: number | null = null;
        let totalTokens: number | null = null;
        let errorMessage: string | undefined;

        try {
          if (apiKey && grounded.intent !== 'UNSUPPORTED' && !grounded.restricted) {
            const policy = await verifyFreeModelPricing(configuredModel);
            if (!policy.allowed) {
              errorMessage = policy.reason;
            } else {
              send('meta', {
                requestId,
                mode: 'openrouter',
                model: configuredModel,
                intent: grounded.intent,
              });
              try {
                const systemPrompt = [
                  `You are Cadence AI, a concise B2B retail operations assistant for ${ctx.user.tenantName}.`,
                  `User role: ${ctx.user.role}. Currency: ${ctx.user.currency}.`,
                  'ONLY state facts and numbers explicitly present in the VERIFIED_DATA JSON below.',
                  'Never fabricate SKUs, totals, or order counts. Keep responses crisp and actionable (max 4 short bullet points).',
                  `VERIFIED_DATA:\n${grounded.groundedContextJson.slice(0, 6000)}`,
                ].join('\n');

                const result = await streamFromOpenRouter({
                  apiKey,
                  model: configuredModel,
                  systemPrompt,
                  userPrompt: parsed.data.message,
                  onDelta: (text) => send('delta', { text }),
                });
                mode = 'openrouter';
                status = 'SUCCESS';
                selectedModel = result.resolvedModel;
                promptTokens = result.usage.promptTokens;
                completionTokens = result.usage.completionTokens;
                totalTokens = result.usage.totalTokens;
              } catch (err) {
                const isRateLimit = err instanceof Error && err.name === 'RateLimitError';
                status = isRateLimit ? 'RATE_LIMITED' : 'ERROR';
                errorMessage = err instanceof Error ? err.message : 'OpenRouter streaming error.';
              }
            }
          } else if (!apiKey) {
            errorMessage = 'OPENROUTER_API_KEY not configured — using live MongoDB fallback.';
          }

          if (mode === 'fallback') {
            send('meta', {
              requestId,
              mode: 'fallback',
              model: 'deterministic-db-fallback',
              intent: grounded.intent,
              fallbackReason: errorMessage ?? null,
            });
            const words = grounded.groundedSummary.split(' ');
            for (let i = 0; i < words.length; i += 4) {
              const slice = words.slice(i, i + 4).join(' ');
              send('delta', { text: i === 0 ? slice : ` ${slice}` });
              await new Promise((r) => setTimeout(r, 12));
            }
          }

          if (grounded.table) {
            send('table', { table: grounded.table });
          }

          const durationMs = Date.now() - startedAt;
          await logAiUsage({
            ctx,
            requestId,
            mode,
            selectedModel,
            intent: grounded.intent,
            promptTokens,
            completionTokens,
            totalTokens,
            status,
            durationMs,
            errorMessage,
          });

          send('usage', {
            requestId,
            mode,
            selectedModel,
            promptTokens,
            completionTokens,
            totalTokens,
            durationMs,
            status,
          });
          send('done', {});
        } catch (unexpected) {
          send('error', {
            message: unexpected instanceof Error ? unexpected.message : 'Stream failed.',
          });
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      },
    });
  } catch (error) {
    return jsonError(error);
  }
}
