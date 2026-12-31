'use client';

import { useRef, useState, type FormEvent } from 'react';
import { HiOutlinePaperAirplane, HiOutlineSparkles } from 'react-icons/hi2';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import type { AssistantUsageRecord, GroundedTable } from '@/types/assistant';
import {
  AssistantMessageBubble,
  type AssistantChatMessage,
} from './AssistantMessageBubble';
import { AssistantUsageCard } from './AssistantUsageCard';

const SAMPLE_PROMPTS = [
  'Which products will run out first?',
  'Show pending orders above 50,000',
  'Which products have low stock?',
  'Show stock across warehouses',
  'Which products are selling the most?',
  'How many orders are awaiting approval?',
];

export function AssistantChat({
  hasApiKey,
  configuredModel,
  tenantName,
  initialLogs,
}: {
  hasApiKey: boolean;
  configuredModel: string;
  tenantName: string;
  initialLogs: readonly AssistantUsageRecord[];
}) {
  const [messages, setMessages] = useState<AssistantChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [logs, setLogs] = useState<AssistantUsageRecord[]>([...initialLogs]);
  const [isBusy, setIsBusy] = useState(false);
  const lastPromptRef = useRef('');

  const refreshLogs = async () => {
    const res = await fetch('/api/assistant/usage');
    if (!res.ok) return;
    const json = (await res.json()) as { data?: AssistantUsageRecord[] };
    if (json.data) setLogs(json.data);
  };

  const sendPrompt = async (promptText: string) => {
    const clean = promptText.trim();
    if (!clean || isBusy) return;
    lastPromptRef.current = clean;
    setInput('');
    setIsBusy(true);

    const userMsgId = crypto.randomUUID();
    const botMsgId = crypto.randomUUID();

    setMessages((prev) => [
      ...prev,
      { id: userMsgId, role: 'user', content: clean },
      { id: botMsgId, role: 'assistant', content: '', isStreaming: true },
    ]);

    try {
      const res = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: clean }),
      });

      if (!res.ok || !res.body) {
        const errJson = (await res.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        throw new Error(errJson?.error?.message ?? `Request failed (HTTP ${res.status}).`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const chunk of events) {
          const line = chunk.trim();
          if (!line.startsWith('data:')) continue;
          const parsed = JSON.parse(line.slice(5).trim()) as {
            type: string;
            payload: Record<string, unknown>;
          };

          if (parsed.type === 'meta') {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === botMsgId
                  ? {
                      ...m,
                      mode: parsed.payload.mode as 'openrouter' | 'fallback',
                      model: String(parsed.payload.model ?? ''),
                      intent: String(parsed.payload.intent ?? ''),
                      fallbackReason:
                        (parsed.payload.fallbackReason as string | null) ?? null,
                    }
                  : m
              )
            );
          } else if (parsed.type === 'delta') {
            const delta = String(parsed.payload.text ?? '');
            setMessages((prev) =>
              prev.map((m) =>
                m.id === botMsgId ? { ...m, content: m.content + delta } : m
              )
            );
          } else if (parsed.type === 'table') {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === botMsgId
                  ? { ...m, table: parsed.payload.table as GroundedTable }
                  : m
              )
            );
          } else if (parsed.type === 'usage') {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === botMsgId
                  ? {
                      ...m,
                      usage: {
                        selectedModel: String(parsed.payload.selectedModel ?? ''),
                        promptTokens: (parsed.payload.promptTokens as number | null) ?? null,
                        completionTokens: (parsed.payload.completionTokens as number | null) ?? null,
                        totalTokens: (parsed.payload.totalTokens as number | null) ?? null,
                        durationMs: Number(parsed.payload.durationMs ?? 0),
                        status: String(parsed.payload.status ?? ''),
                      },
                    }
                  : m
              )
            );
          } else if (parsed.type === 'error') {
            throw new Error(String(parsed.payload.message ?? 'Streaming error.'));
          }
        }
      }

      setMessages((prev) =>
        prev.map((m) => (m.id === botMsgId ? { ...m, isStreaming: false } : m))
      );
      await refreshLogs();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to get assistant response.';
      setMessages((prev) =>
        prev.map((m) =>
          m.id === botMsgId ? { ...m, isStreaming: false, error: msg } : m
        )
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendPrompt(input);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={hasApiKey ? 'success' : 'warning'}>
          {hasApiKey
            ? `OpenRouter Free Mode · ${configuredModel}`
            : 'Deterministic DB Fallback Mode (No OPENROUTER_API_KEY set)'}
        </Badge>
        <Badge variant="neutral">Scoped strictly to {tenantName}</Badge>
      </div>

      <Card>
        <CardContent className="space-y-4 pt-5">
          {messages.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/60 p-6 text-center">
              <HiOutlineSparkles className="mx-auto h-7 w-7 text-indigo-600" />
              <p className="mt-2 text-sm font-semibold text-slate-900">
                Ask a question grounded in your live MongoDB data
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Responses stream in real time, obey your role and company permissions, and never run arbitrary DB queries.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {SAMPLE_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendPrompt(prompt)}
                    className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-800 cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4 max-h-[520px] overflow-y-auto pr-1">
              {messages.map((msg) => (
                <AssistantMessageBubble
                  key={msg.id}
                  msg={msg}
                  onRetry={() => void sendPrompt(lastPromptRef.current)}
                />
              ))}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex gap-2 border-t border-slate-200 pt-4">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about stockouts, pending orders > ₹50,000, warehouses, top products…"
              aria-label="Ask operations AI assistant"
              disabled={isBusy}
              className="flex-1"
            />
            <Button type="submit" disabled={isBusy || !input.trim()}>
              <HiOutlinePaperAirplane className="h-4 w-4" />
              {isBusy ? 'Streaming…' : 'Send'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <AssistantUsageCard logs={logs} />
    </div>
  );
}
