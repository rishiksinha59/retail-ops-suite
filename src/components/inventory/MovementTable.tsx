import Link from 'next/link';
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable';
import { EmptyState } from '@/components/shared/EmptyState';
import { MovementTypeBadge } from '@/components/inventory/StockHealthBadge';
import { formatDateTime } from '@/lib/utils/format';
import type { StockMovementItem } from '@/types/inventory';
import { HiOutlineClock } from 'react-icons/hi2';

export function MovementTable({
  movements,
  showProduct = true,
}: {
  movements: readonly StockMovementItem[];
  showProduct?: boolean;
}) {
  const columns: DataTableColumn<StockMovementItem>[] = [
    {
      id: 'time',
      header: 'When',
      cell: (m) => (
        <span className="whitespace-nowrap text-xs text-slate-600 tabular-nums">
          {formatDateTime(m.createdAt)}
        </span>
      ),
    },
    ...(showProduct
      ? [
          {
            id: 'product',
            header: 'Product',
            cell: (m: StockMovementItem) => (
              <Link
                href={`/inventory/${m.productId}`}
                className="flex flex-col hover:text-indigo-700"
              >
                <span className="font-mono text-xs font-medium text-slate-900">
                  {m.sku}
                </span>
                <span className="max-w-[180px] truncate text-xs text-slate-500">
                  {m.productName}
                </span>
              </Link>
            ),
          },
        ]
      : []),
    {
      id: 'warehouse',
      header: 'Warehouse',
      cell: (m) => (
        <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-700">
          {m.warehouseCode}
        </span>
      ),
    },
    {
      id: 'type',
      header: 'Type',
      cell: (m) => <MovementTypeBadge type={m.movementType} />,
    },
    {
      id: 'delta',
      header: 'On-hand Δ',
      align: 'right',
      cell: (m) => (
        <span
          className={`font-mono text-xs font-semibold tabular-nums ${
            m.quantityDelta > 0
              ? 'text-emerald-700'
              : m.quantityDelta < 0
                ? 'text-red-700'
                : 'text-slate-400'
          }`}
        >
          {m.quantityDelta > 0 ? `+${m.quantityDelta}` : m.quantityDelta}
        </span>
      ),
    },
    {
      id: 'resDelta',
      header: 'Reserved Δ',
      align: 'right',
      cell: (m) => (
        <span
          className={`font-mono text-xs font-semibold tabular-nums ${
            m.reservedDelta > 0
              ? 'text-amber-700'
              : m.reservedDelta < 0
                ? 'text-sky-700'
                : 'text-slate-400'
          }`}
        >
          {m.reservedDelta > 0 ? `+${m.reservedDelta}` : m.reservedDelta}
        </span>
      ),
    },
    {
      id: 'after',
      header: 'After (OH / Res)',
      align: 'right',
      cell: (m) => (
        <span className="font-mono text-xs text-slate-700 tabular-nums">
          {m.onHandAfter} / {m.reservedAfter}
        </span>
      ),
    },
    {
      id: 'reason',
      header: 'Reason',
      cell: (m) => (
        <span className="text-xs text-slate-700">
          {m.orderNumber && m.reason.includes(m.orderNumber) ? (
            <>
              {m.reason.replace(m.orderNumber, '').trim()}{' '}
              <Link
                href={`/orders/${m.orderId}`}
                className="font-mono text-[11px] font-medium text-indigo-600 hover:underline"
              >
                {m.orderNumber}
              </Link>
            </>
          ) : (
            <>
              {m.reason}
              {m.orderNumber && (
                <Link
                  href={`/orders/${m.orderId}`}
                  className="ml-1.5 font-mono text-[11px] text-indigo-600 hover:underline"
                >
                  ({m.orderNumber})
                </Link>
              )}
            </>
          )}
        </span>
      ),
    },
    {
      id: 'actor',
      header: 'Performed by',
      cell: (m) => (
        <span className="whitespace-nowrap text-xs text-slate-600">
          {m.performedByName}
        </span>
      ),
    },
  ];

  return (
    <DataTable
      caption="Stock movement audit history"
      columns={columns}
      rows={movements}
      getRowKey={(m) => m.id}
      emptyState={
        <EmptyState
          icon={<HiOutlineClock />}
          title="No stock movements found"
          description="Stock adjustments, opening balances, reservations, releases, and dispatches appear here automatically."
        />
      }
    />
  );
}
