import 'server-only';

export interface OpenRouterUsage {
  promptTokens: number | null;
  completionTokens: number | null;
  totalTokens: number | null;
}

export interface StreamOpenRouterParams {
  apiKey: string;
  model: string;
  systemPrompt: string;
  userPrompt: string;
  onDelta: (chunk: string) => void;
  signal?: AbortSignal;
}

export async function streamFromOpenRouter(
  params: StreamOpenRouterParams
): Promise<{
  text: string;
  usage: OpenRouterUsage;
  resolvedModel: string;
}> {
  const baseBody = {
    model: params.model,
    stream: true,
    temperature: 0.2,
    max_tokens: 1200,
    messages: [
      { role: 'system', content: params.systemPrompt },
      { role: 'user', content: params.userPrompt },
    ],
  };

  let res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000',
      'X-Title': process.env.OPENROUTER_APP_TITLE ?? 'Cadence Retail Ops Suite',
    },
    // Disable hidden thinking tokens so reasoning-capable free models stream content immediately.
    body: JSON.stringify({ ...baseBody, reasoning: { max_tokens: 0 } }),
    signal: params.signal ?? AbortSignal.timeout(25_000),
  });

  if (res.status === 400) {
    res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${params.apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000',
        'X-Title': process.env.OPENROUTER_APP_TITLE ?? 'Cadence Retail Ops Suite',
      },
      body: JSON.stringify(baseBody),
      signal: params.signal ?? AbortSignal.timeout(25_000),
    });
  }

  if (res.status === 429) {
    const err = new Error('OpenRouter free tier rate limit reached (HTTP 429).');
    err.name = 'RateLimitError';
    throw err;
  }
  if (!res.ok || !res.body) {
    throw new Error(`OpenRouter request failed (HTTP ${res.status}).`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let fullText = '';
  let resolvedModel = params.model;
  let usage: OpenRouterUsage = {
    promptTokens: null,
    completionTokens: null,
    totalTokens: null,
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line.startsWith('data:')) continue;
      const dataStr = line.slice(5).trim();
      if (!dataStr || dataStr === '[DONE]') continue;

      let parsed: {
        model?: string;
        error?: { message?: string; code?: number };
        choices?: Array<{ delta?: { content?: string } }>;
        usage?: {
          prompt_tokens?: number;
          completion_tokens?: number;
          total_tokens?: number;
        };
      };
      try {
        parsed = JSON.parse(dataStr) as typeof parsed;
      } catch {
        // Ignore malformed SSE fragment safely.
        continue;
      }

      if (parsed.error) {
        const msg =
          typeof parsed.error.message === 'string' && parsed.error.message.trim()
            ? parsed.error.message
            : 'OpenRouter stream error.';
        const err = new Error(msg);
        if (parsed.error.code === 429) {
          err.name = 'RateLimitError';
        }
        throw err;
      }

      if (parsed.model) resolvedModel = parsed.model;
      const token = parsed.choices?.[0]?.delta?.content;
      if (typeof token === 'string' && token.length > 0) {
        fullText += token;
        params.onDelta(token);
      }
      if (parsed.usage) {
        usage = {
          promptTokens:
            typeof parsed.usage.prompt_tokens === 'number'
              ? parsed.usage.prompt_tokens
              : null,
          completionTokens:
            typeof parsed.usage.completion_tokens === 'number'
              ? parsed.usage.completion_tokens
              : null,
          totalTokens:
            typeof parsed.usage.total_tokens === 'number'
              ? parsed.usage.total_tokens
              : null,
        };
      }
    }
  }

  if (!fullText.trim()) {
    throw new Error('OpenRouter returned an empty streamed response.');
  }

  return { text: fullText, usage, resolvedModel };
}
