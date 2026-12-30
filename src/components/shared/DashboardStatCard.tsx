import type { ReactNode } from 'react';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils/cn';

interface DashboardStatCardProps {
  label: string;
  value: string | number;
  helper?: string;
  icon: ReactNode;
  tone?: 'default' | 'success' | 'warning' | 'danger' | 'info';
  className?: string;
}

const TONE_CLASSES: Record<NonNullable<DashboardStatCardProps['tone']>, string> = {
  default: 'bg-indigo-50 text-indigo-600',
  success: 'bg-emerald-50 text-emerald-700',
  warning: 'bg-amber-50 text-amber-700',
  danger: 'bg-red-50 text-red-700',
  info: 'bg-sky-50 text-sky-700',
};

export function DashboardStatCard({
  label,
  value,
  helper,
  icon,
  tone = 'default',
  className,
}: DashboardStatCardProps) {
  return (
    <Card className={cn('p-5', className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-[0.06em] text-slate-500">
            {label}
          </p>
          <p className="tabular-nums mt-2 text-2xl font-semibold tracking-tight text-slate-900">
            {value}
          </p>
          {helper && <p className="mt-1 text-xs text-slate-500">{helper}</p>}
        </div>
        <span
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-lg',
            TONE_CLASSES[tone]
          )}
        >
          {icon}
        </span>
      </div>
    </Card>
  );
}
