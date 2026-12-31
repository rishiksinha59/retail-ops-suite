'use client';

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { TrendPoint } from '@/types/analytics';

function formatCompactINR(value: number): string {
  if (value >= 100_000) return `₹${(value / 100_000).toFixed(1)}L`;
  if (value >= 1_000) return `₹${(value / 1_000).toFixed(0)}k`;
  return `₹${value}`;
}

export function OrderTrendChart({ data }: { data: readonly TrendPoint[] }) {
  if (data.length === 0) {
    return (
      <div className="flex h-[240px] items-center justify-center text-sm text-slate-500">
        No order activity recorded in the last 30 days.
      </div>
    );
  }

  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={[...data]} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="orderValueFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#3b4fe4" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#3b4fe4" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: '#64748b' }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            tickFormatter={formatCompactINR}
            tick={{ fontSize: 11, fill: '#64748b' }}
            tickLine={false}
            axisLine={false}
            width={58}
          />
          <Tooltip
            formatter={(val) => [
              `₹${Number(val ?? 0).toLocaleString('en-IN')}`,
              'Order value',
            ]}
            labelFormatter={(label) => `Date: ${String(label)}`}
            contentStyle={{
              borderRadius: '10px',
              border: '1px solid #e2e8f0',
              fontSize: '12px',
            }}
          />
          <Area
            type="monotone"
            dataKey="orderValue"
            stroke="#3b4fe4"
            strokeWidth={2}
            fill="url(#orderValueFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
