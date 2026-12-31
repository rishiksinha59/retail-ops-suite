import Link from 'next/link';
import { notFound } from 'next/navigation';
import { HiOutlineArrowLeft } from 'react-icons/hi2';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shared/PageHeader';
import { OrderStatusBadge } from '@/components/shared/StatusBadge';
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable';
import { OrderTimeline } from '@/components/orders/OrderTimeline';
import { OrderActionButtons } from '@/components/orders/OrderActionButtons';
import { MovementTypeBadge } from '@/components/inventory/StockHealthBadge';
import { requirePageAuth } from '@/lib/auth/session';
import { getAvailableActions } from '@/services/orders/order-rules';
import { getOrderDetail } from '@/services/orders/order-queries';
import { formatCurrency, formatDateTime, formatNumber } from '@/lib/utils/format';
import type { OrderLineItem } from '@/types/domain';
import type { OrderStockMovementSummary } from '@/types/orders';

export const dynamic = 'force-dynamic';

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await requirePageAuth('order:read');
  const { id } = await params;
  const order = await getOrderDetail(ctx.tenantId, ctx.user.role, id);

  if (!order) {
    notFound();
  }

  const actions = getAvailableActions(order.status, ctx.user.role).map((r) => ({
    action: r.action,
    label: r.label,
  }));

  const lineColumns: DataTableColumn<OrderLineItem>[] = [
    {
      id: 'product',
      header: 'Product / SKU',
      cell: (li) => (
        <Link href={`/inventory/${li.productId}`} className="group block">
          <p className="font-medium text-slate-900 group-hover:text-indigo-700">
            {li.productName}
          </p>
          <p className="font-mono text-xs text-slate-500">{li.sku}</p>
        </Link>
      ),
    },
    {
      id: 'warehouse',
      header: 'Warehouse',
      cell: (li) => (
        <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-700">
          {li.warehouseCode}
        </span>
      ),
    },
    {
      id: 'qty',
      header: 'Quantity',
      align: 'right',
      cell: (li) => <span className="tabular-nums font-medium">{formatNumber(li.quantity)}</span>,
    },
    {
      id: 'price',
      header: 'Unit Price',
      align: 'right',
      cell: (li) => <span className="tabular-nums">{formatCurrency(li.unitPrice, ctx.user.currency)}</span>,
    },
    {
      id: 'total',
      header: 'Line Total',
      align: 'right',
      cell: (li) => (
        <span className="tabular-nums font-semibold text-slate-900">
          {formatCurrency(li.lineTotal, ctx.user.currency)}
        </span>
      ),
    },
  ];

  const movColumns: DataTableColumn<OrderStockMovementSummary>[] = [
    {
      id: 'when',
      header: 'When',
      cell: (m) => <span className="text-xs text-slate-600 tabular-nums whitespace-nowrap">{formatDateTime(m.createdAt)}</span>,
    },
    {
      id: 'type',
      header: 'Effect',
      cell: (m) => <MovementTypeBadge type={m.movementType} />,
    },
    {
      id: 'oh',
      header: 'On-hand Δ',
      align: 'right',
      cell: (m) => <span className="font-mono text-xs tabular-nums">{m.quantityDelta > 0 ? `+${m.quantityDelta}` : m.quantityDelta}</span>,
    },
    {
      id: 'res',
      header: 'Reserved Δ',
      align: 'right',
      cell: (m) => <span className="font-mono text-xs tabular-nums">{m.reservedDelta > 0 ? `+${m.reservedDelta}` : m.reservedDelta}</span>,
    },
    {
      id: 'after',
      header: 'After (OH / Res)',
      align: 'right',
      cell: (m) => <span className="font-mono text-xs tabular-nums">{m.onHandAfter} / {m.reservedAfter}</span>,
    },
    {
      id: 'actor',
      header: 'By',
      cell: (m) => <span className="text-xs text-slate-700 whitespace-nowrap">{m.performedByName}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2 text-slate-600">
        <Link href="/orders">
          <HiOutlineArrowLeft className="h-4 w-4" />
          Back to Orders
        </Link>
      </Button>

      <PageHeader
        eyebrow={`${order.customerName} · Created by ${order.createdByName}`}
        title={order.orderNumber}
        description={order.notes || 'Wholesale multi-product supply order'}
        actions={
          <div className="flex items-center gap-3">
            <span className="text-xl font-semibold text-slate-900 tabular-nums">
              {formatCurrency(order.totalAmount, ctx.user.currency)}
            </span>
            <OrderStatusBadge status={order.status} />
          </div>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Order Timeline</CardTitle>
          <CardDescription>
            Every status change is validated server-side and recorded in an append-only event log.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <OrderTimeline status={order.status} events={order.events} />
          <div className="border-t border-slate-200 pt-4">
            <OrderActionButtons orderId={order.id} actions={actions} />
          </div>
        </CardContent>
      </Card>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight text-slate-900">
          Line Items ({order.lineItems.length})
        </h2>
        <DataTable
          caption="Order line items"
          columns={lineColumns}
          rows={order.lineItems}
          getRowKey={(li) => `${li.productId}_${li.warehouseId}`}
        />
      </section>

      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Audit Event Log</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {order.events.map((ev) => (
                <li
                  key={ev.id}
                  className="rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">
                      {ev.previousStatus ? `${ev.previousStatus} → ${ev.newStatus}` : `Created (${ev.newStatus})`}
                    </span>
                    <span className="text-slate-500 tabular-nums">{formatDateTime(ev.createdAt)}</span>
                  </div>
                  <p className="mt-1 text-slate-600">{ev.notes}</p>
                  <p className="mt-0.5 text-slate-500">By {ev.performedByName}</p>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <div className="space-y-3">
          <h2 className="text-base font-semibold tracking-tight text-slate-900">
            Linked Stock Movements ({order.stockMovements.length})
          </h2>
          {order.stockMovements.length > 0 ? (
            <DataTable
              caption="Linked inventory movements"
              columns={movColumns}
              rows={order.stockMovements}
              getRowKey={(m) => m.id}
            />
          ) : (
            <Card className="p-6 text-sm text-slate-600">
              No stock movements yet. Stock is reserved when an Admin approves this order and deducted when Warehouse dispatches it.
            </Card>
          )}
        </div>
      </section>
    </div>
  );
}
