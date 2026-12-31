import Link from 'next/link';
import {
  HiOutlineArrowRight,
  HiOutlineBuildingStorefront,
  HiOutlineClipboardDocumentList,
  HiOutlinePlus,
} from 'react-icons/hi2';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shared/PageHeader';
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable';
import { EmptyState } from '@/components/shared/EmptyState';
import { Pagination } from '@/components/shared/Pagination';
import { OrderStatusBadge } from '@/components/shared/StatusBadge';
import { OrderToolbar } from '@/components/orders/OrderToolbar';
import { requirePageAuth } from '@/lib/auth/session';
import { hasPermission } from '@/lib/permissions/permissions';
import { orderQuerySchema } from '@/lib/validation/orders';
import { listOrders } from '@/services/orders/order-queries';
import { formatCurrency, formatDateTime, formatNumber } from '@/lib/utils/format';
import type { OrderListItem } from '@/types/orders';

export const dynamic = 'force-dynamic';

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requirePageAuth('order:read');
  const raw = await searchParams;
  const normalized: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (typeof v === 'string') normalized[k] = v;
  }

  const parsed = orderQuerySchema.safeParse(normalized);
  const query = parsed.success
    ? parsed.data
    : {
        page: 1,
        pageSize: 20,
        search: '',
        status: 'all' as const,
        customerId: '',
        minAmount: undefined,
        sortBy: 'createdAt' as const,
        sortDir: 'desc' as const,
      };

  const result = await listOrders(ctx.tenantId, ctx.user.role, query);
  const canCreate = hasPermission(ctx.user.role, 'order:create');

  const buildPageHref = (targetPage: number) => {
    const params = new URLSearchParams();
    if (query.search) params.set('search', query.search);
    if (query.status !== 'all') params.set('status', query.status);
    if (query.minAmount) params.set('minAmount', String(query.minAmount));
    if (query.sortBy !== 'createdAt') params.set('sortBy', query.sortBy);
    if (query.sortDir !== 'desc') params.set('sortDir', query.sortDir);
    params.set('page', String(targetPage));
    return `/orders?${params.toString()}`;
  };

  const columns: DataTableColumn<OrderListItem>[] = [
    {
      id: 'order',
      header: 'Order #',
      cell: (o) => (
        <Link
          href={`/orders/${o.id}`}
          className="font-mono text-xs font-semibold text-indigo-700 hover:underline whitespace-nowrap"
        >
          {o.orderNumber}
        </Link>
      ),
    },
    {
      id: 'customer',
      header: 'Retail Customer',
      cell: (o) => <span className="font-medium text-slate-900">{o.customerName}</span>,
    },
    {
      id: 'items',
      header: 'Items / Units',
      align: 'right',
      cell: (o) => (
        <span className="text-xs text-slate-600 tabular-nums whitespace-nowrap">
          {o.itemCount} SKU · {formatNumber(o.totalUnits)} units
        </span>
      ),
    },
    {
      id: 'total',
      header: 'Order Value',
      align: 'right',
      cell: (o) => (
        <span className="font-semibold text-slate-900 tabular-nums whitespace-nowrap">
          {formatCurrency(o.totalAmount, ctx.user.currency)}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      cell: (o) => <OrderStatusBadge status={o.status} />,
    },
    {
      id: 'created',
      header: 'Created',
      cell: (o) => (
        <span className="text-xs text-slate-500 whitespace-nowrap tabular-nums">
          {formatDateTime(o.createdAt)}
        </span>
      ),
    },
    {
      id: 'action',
      header: '',
      align: 'right',
      cell: (o) => (
        <Link
          href={`/orders/${o.id}`}
          className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-indigo-600 hover:text-indigo-800"
        >
          View
          <HiOutlineArrowRight className="h-3.5 w-3.5" />
        </Link>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        eyebrow={`Orders · ${ctx.user.tenantName}`}
        title="Retail Orders & Fulfillment"
        description={
          ctx.user.role === 'WAREHOUSE'
            ? `${formatNumber(result.total)} fulfillment orders visible to Warehouse (Approved, Packed, Dispatched, Delivered, Cancelled).`
            : `${formatNumber(result.total)} wholesale orders backed by ACID MongoDB stock reservations.`
        }
        actions={
          <>
            <Button asChild variant="outline" size="sm">
              <Link href="/orders/customers">
                <HiOutlineBuildingStorefront className="h-4 w-4" />
                Customers
              </Link>
            </Button>
            {canCreate && (
              <Button asChild size="sm">
                <Link href="/orders/new">
                  <HiOutlinePlus className="h-4 w-4" />
                  New order
                </Link>
              </Button>
            )}
          </>
        }
      />

      <OrderToolbar
        role={ctx.user.role}
        initialSearch={query.search}
        initialStatus={query.status}
        initialMinAmount={query.minAmount ? String(query.minAmount) : ''}
        initialSortBy={query.sortBy}
        initialSortDir={query.sortDir}
      />

      <DataTable
        caption="Tenant retail orders"
        columns={columns}
        rows={result.items}
        getRowKey={(o) => o.id}
        emptyState={
          <EmptyState
            icon={<HiOutlineClipboardDocumentList />}
            title="No matching orders"
            description="Adjust your filters or create a new retail store order."
            action={
              <Button asChild variant="outline" size="sm">
                <Link href="/orders">Clear filters</Link>
              </Button>
            }
          />
        }
      />

      <Pagination
        page={result.page}
        totalPages={result.totalPages}
        total={result.total}
        pageSize={result.pageSize}
        prevHref={result.page > 1 ? buildPageHref(result.page - 1) : null}
        nextHref={result.page < result.totalPages ? buildPageHref(result.page + 1) : null}
      />
    </div>
  );
}
