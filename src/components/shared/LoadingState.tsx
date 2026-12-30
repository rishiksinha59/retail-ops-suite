import { Card } from '@/components/ui/card';

export function LoadingState({ rows = 6 }: { rows?: number }) {
  const placeholders = Array.from({ length: rows }, (_, i) => `sk_${i}`);
  return (
    <Card className="p-5" aria-busy="true" aria-label="Loading content">
      <div className="space-y-3 animate-pulse">
        <div className="h-5 w-48 rounded bg-slate-200" />
        <div className="h-9 w-full rounded bg-slate-100" />
        {placeholders.map((id) => (
          <div key={id} className="h-11 w-full rounded bg-slate-100" />
        ))}
      </div>
    </Card>
  );
}
