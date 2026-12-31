'use client';

import { useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { SearchInput } from '@/components/shared/SearchInput';
import type { Role } from '@/types/domain';
import { WAREHOUSE_VISIBLE_STATUSES } from '@/services/orders/order-rules';
import { ORDER_STATUS_VALUES } from '@/lib/validation/orders';

export function OrderToolbar({
  role,
  initialSearch,
  initialStatus,
  initialMinAmount,
  initialSortBy,
  initialSortDir,
}: {
  role: Role;
  initialSearch: string;
  initialStatus: string;
  initialMinAmount: string;
  initialSortBy: string;
  initialSortDir: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const updateParam = useCallback(
    (updates: Record<string, string>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [k, v] of Object.entries(updates)) {
        if (!v || v === 'all') next.delete(k);
        else next.set(k, v);
      }
      next.set('page', '1');
      router.push(`/orders?${next.toString()}`);
    },
    [router, searchParams]
  );

  const handleSearch = useCallback(
    (val: string) => updateParam({ search: val.trim() }),
    [updateParam]
  );

  const statuses =
    role === 'WAREHOUSE' ? WAREHOUSE_VISIBLE_STATUSES : ORDER_STATUS_VALUES;
  const selectClass =
    'h-9 rounded-md border border-input bg-card px-2.5 text-sm text-foreground shadow-xs';

  return (
    <div className="mb-4 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3.5 lg:flex-row lg:items-center">
      <div className="flex-1 lg:max-w-xs">
        <SearchInput
          value={initialSearch}
          onChange={handleSearch}
          placeholder="Search order # or store…"
          ariaLabel="Search orders"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label="Filter by order status"
          className={selectClass}
          value={initialStatus || 'all'}
          onChange={(e) => updateParam({ status: e.target.value })}
        >
          <option value="all">All statuses</option>
          {statuses.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by minimum value"
          className={selectClass}
          value={initialMinAmount || 'all'}
          onChange={(e) => updateParam({ minAmount: e.target.value })}
        >
          <option value="all">Any amount</option>
          <option value="25000">Above ₹25,000</option>
          <option value="50000">Above ₹50,000</option>
          <option value="100000">Above ₹1,00,000</option>
        </select>

        <select
          aria-label="Sort orders"
          className={selectClass}
          value={`${initialSortBy}:${initialSortDir}`}
          onChange={(e) => {
            const [sortBy = 'createdAt', sortDir = 'desc'] = e.target.value.split(':');
            updateParam({ sortBy, sortDir });
          }}
        >
          <option value="createdAt:desc">Newest first</option>
          <option value="createdAt:asc">Oldest first</option>
          <option value="totalAmount:desc">Value (High–Low)</option>
          <option value="totalAmount:asc">Value (Low–High)</option>
        </select>
      </div>
    </div>
  );
}
