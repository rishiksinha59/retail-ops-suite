import { HiOutlineArrowPath } from 'react-icons/hi2';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { GroundedTable } from '@/types/assistant';

export interface AssistantChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  mode?: 'openrouter' | 'fallback';
  model?: string;
  fallbackReason?: string | null;
  intent?: string;
  table?: GroundedTable | null;
  usage?: {
    selectedModel?: string;
    promptTokens: number | null;
    completionTokens: number | null;
    totalTokens: number | null;
    durationMs: number;
    status: string;
  };
  error?: string;
  isStreaming?: boolean;
}

export function AssistantMessageBubble({
  msg,
  onRetry,
}: {
  msg: AssistantChatMessage;
  onRetry: () => void;
}) {
  return (
    <div
      className={
        msg.role === 'user'
          ? 'ml-auto max-w-[85%] rounded-2xl bg-indigo-600 px-4 py-3 text-sm text-white'
          : 'mr-auto max-w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-sm text-slate-800 shadow-xs'
      }
    >
      {msg.role === 'assistant' && msg.mode && (
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <Badge variant={msg.mode === 'openrouter' ? 'success' : 'warning'}>
            {msg.mode === 'openrouter' ? 'Live LLM' : 'DB Fallback'}
          </Badge>
          {msg.intent && (
            <span className="font-mono text-[10px] text-slate-500">{msg.intent}</span>
          )}
          {msg.fallbackReason && (
            <span className="text-[11px] text-amber-800">{msg.fallbackReason}</span>
          )}
        </div>
      )}

      {msg.error ? (
        <div className="space-y-2 text-red-700">
          <p role="alert" className="text-xs font-medium">{msg.error}</p>
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            <HiOutlineArrowPath className="h-3.5 w-3.5" />
            Retry
          </Button>
        </div>
      ) : (
        <p className="whitespace-pre-wrap leading-relaxed">
          {msg.content || (msg.isStreaming ? 'Querying live database…' : '')}
        </p>
      )}

      {msg.table && (
        <div className="mt-3 overflow-x-auto rounded-lg border border-slate-200">
          <p className="border-b border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-semibold text-slate-700">
            {msg.table.title}
          </p>
          <table className="w-full text-xs">
            <thead className="bg-slate-50/70 text-slate-500">
              <tr>
                {msg.table.columns.map((col) => (
                  <th key={col} className="whitespace-nowrap px-3 py-2 text-left font-medium">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {msg.table.rows.map((row, rIdx) => (
                <tr key={`${msg.id}-r-${row[0] ?? rIdx}`}>
                  {row.map((cell, cIdx) => (
                    <td
                      key={`${msg.id}-c-${msg.table?.columns[cIdx] ?? cIdx}`}
                      className="whitespace-nowrap px-3 py-2 tabular-nums text-slate-700"
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {msg.usage && (
        <p className="mt-2.5 border-t border-slate-100 pt-2 font-mono text-[10px] text-slate-500">
          {msg.usage.selectedModel ?? msg.model} · {msg.usage.durationMs}ms · Tokens:{' '}
          {msg.usage.totalTokens !== null
            ? `${msg.usage.totalTokens} (in ${msg.usage.promptTokens ?? '—'} / out ${msg.usage.completionTokens ?? '—'})`
            : 'unavailable (fallback)'}
        </p>
      )}
    </div>
  );
}
