import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDateTime } from '@/lib/utils/format';
import type { AssistantUsageRecord } from '@/types/assistant';

export function AssistantUsageCard({
  logs,
}: {
  logs: readonly AssistantUsageRecord[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Recent AI Usage Logs</CardTitle>
      </CardHeader>
      <CardContent>
        {logs.length === 0 ? (
          <p className="text-xs text-slate-500">No assistant queries logged yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2 pr-4 text-left font-medium">When</th>
                  <th className="py-2 pr-4 text-left font-medium">Mode</th>
                  <th className="py-2 pr-4 text-left font-medium">Intent</th>
                  <th className="py-2 pr-4 text-left font-medium">Status</th>
                  <th className="py-2 pr-4 text-right font-medium">Tokens</th>
                  <th className="py-2 text-right font-medium">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-2 pr-4 text-slate-600 whitespace-nowrap">
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td className="py-2 pr-4">
                      <Badge variant={log.mode === 'openrouter' ? 'success' : 'warning'}>
                        {log.mode}
                      </Badge>
                    </td>
                    <td className="py-2 pr-4 font-mono text-slate-700">{log.intent}</td>
                    <td className="py-2 pr-4 text-slate-600">{log.status}</td>
                    <td className="py-2 pr-4 text-right font-mono text-slate-700">
                      {log.totalTokens !== null ? log.totalTokens : 'N/A'}
                    </td>
                    <td className="py-2 text-right font-mono text-slate-600">
                      {log.durationMs}ms
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
