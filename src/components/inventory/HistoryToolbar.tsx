'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import type { SafeWarehouse } from '@/lib/dal/tenant';

export function HistoryToolbar({
  warehouses,
  initialWarehouseId,
  initialType,
}: {
  warehouses: readonly SafeWarehouse[];
  initialWarehouseId: string;
  initialType: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams.toString());
    if (!value || value === 'all') next.delete(key);
    else next.set(key, value);
    next.set('page', '1');
    router.push(`/inventory/history?${next.toString()}`);
  };

  const selectClass =
    'h-9 rounded-md border border-input bg-card px-2.5 text-sm text-foreground shadow-xs';

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-3.5">
      <select
        aria-label="Filter movements by warehouse"
        className={selectClass}
        value={initialWarehouseId || 'all'}
        onChange={(e) => update('warehouseId', e.target.value)}
      >
        <option value="all">All warehouses</option>
        {warehouses.map((w) => (
          <option key={w.id} value={w.id}>
            {w.code} · {w.city}
          </option>
        ))}
      </select>

      <select
        aria-label="Filter movements by type"
        className={selectClass}
        value={initialType || 'all'}
        onChange={(e) => update('movementType', e.target.value)}
      >
        <option value="all">All movement types</option>
        <option value="INITIAL">Opening</option>
        <option value="ADJUSTMENT">Adjustment</option>
        <option value="RESERVE">Reserved</option>
        <option value="RELEASE">Released</option>
        <option value="DISPATCH">Dispatched</option>
      </select>
    </div>
  );
}
