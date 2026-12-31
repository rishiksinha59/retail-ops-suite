'use client';

import { useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { SearchInput } from '@/components/shared/SearchInput';
import type { SafeWarehouse } from '@/lib/dal/tenant';

interface InventoryToolbarProps {
  categories: readonly string[];
  warehouses: readonly SafeWarehouse[];
  initialSearch: string;
  initialCategory: string;
  initialWarehouseId: string;
  initialStatus: string;
  initialSortBy: string;
  initialSortDir: string;
}

export function InventoryToolbar({
  categories,
  warehouses,
  initialSearch,
  initialCategory,
  initialWarehouseId,
  initialStatus,
  initialSortBy,
  initialSortDir,
}: InventoryToolbarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const updateParam = useCallback(
    (updates: Record<string, string>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, val] of Object.entries(updates)) {
        if (!val || val === 'all') next.delete(key);
        else next.set(key, val);
      }
      next.set('page', '1');
      router.push(`/inventory?${next.toString()}`);
    },
    [router, searchParams]
  );

  const handleSearchChange = useCallback(
    (value: string) => {
      updateParam({ search: value.trim() });
    },
    [updateParam]
  );

  const selectClass =
    'h-9 rounded-md border border-input bg-card px-2.5 text-sm text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

  return (
    <div className="mb-4 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3.5 lg:flex-row lg:items-center">
      <div className="flex-1 lg:max-w-xs">
        <SearchInput
          value={initialSearch}
          onChange={handleSearchChange}
          placeholder="Search SKU, name, or category…"
          ariaLabel="Search inventory products"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label="Filter by category"
          className={selectClass}
          value={initialCategory || 'all'}
          onChange={(e) => updateParam({ category: e.target.value })}
        >
          <option value="all">All categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by warehouse"
          className={selectClass}
          value={initialWarehouseId || 'all'}
          onChange={(e) => updateParam({ warehouseId: e.target.value })}
        >
          <option value="all">All warehouses</option>
          {warehouses.map((wh) => (
            <option key={wh.id} value={wh.id}>
              {wh.code} · {wh.city}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by stock status"
          className={selectClass}
          value={initialStatus || 'all'}
          onChange={(e) => updateParam({ stockStatus: e.target.value })}
        >
          <option value="all">All stock states</option>
          <option value="attention">Needs attention (Low + Out)</option>
          <option value="healthy">Healthy</option>
          <option value="low">Low stock</option>
          <option value="out">Out of stock</option>
        </select>

        <select
          aria-label="Sort products"
          className={selectClass}
          value={`${initialSortBy}:${initialSortDir}`}
          onChange={(e) => {
            const [sortBy = 'sku', sortDir = 'asc'] = e.target.value.split(':');
            updateParam({ sortBy, sortDir });
          }}
        >
          <option value="sku:asc">SKU (A–Z)</option>
          <option value="name:asc">Name (A–Z)</option>
          <option value="unitPrice:desc">Price (High–Low)</option>
          <option value="unitPrice:asc">Price (Low–High)</option>
          <option value="available:asc">Available (Low–High)</option>
          <option value="available:desc">Available (High–Low)</option>
        </select>
      </div>
    </div>
  );
}
