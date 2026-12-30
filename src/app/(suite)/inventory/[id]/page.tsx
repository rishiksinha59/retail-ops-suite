import Link from 'next/link';
import { notFound } from 'next/navigation';
import { HiOutlineArrowLeft } from 'react-icons/hi2';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shared/PageHeader';
import { StockHealthBadge } from '@/components/inventory/StockHealthBadge';
import { EditProductModal } from '@/components/inventory/EditProductModal';
import { AdjustStockForm } from '@/components/inventory/AdjustStockForm';
import { MovementTable } from '@/components/inventory/MovementTable';
import { requirePageAuth } from '@/lib/auth/session';
import { hasPermission } from '@/lib/permissions/permissions';
import { getProductDetail } from '@/services/inventory/inventory-queries';
import { formatCurrency, formatNumber } from '@/lib/utils/format';

export const dynamic = 'force-dynamic';

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await requirePageAuth('inventory:read');
  const { id } = await params;
  const product = await getProductDetail(ctx.tenantId, id);

  if (!product) {
    notFound();
  }

  const canWrite = hasPermission(ctx.user.role, 'inventory:write');
  const canAdjust = hasPermission(ctx.user.role, 'inventory:adjust');

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Button asChild variant="ghost" size="sm" className="-ml-2 text-slate-600">
          <Link href="/inventory">
            <HiOutlineArrowLeft className="h-4 w-4" />
            Back to Inventory
          </Link>
        </Button>
      </div>

      <PageHeader
        eyebrow={`${product.category} · ${product.sku}`}
        title={product.name}
        description={product.description || 'Wholesale catalog SKU tracked across company warehouses.'}
        actions={
          <div className="flex items-center gap-2.5">
            <StockHealthBadge health={product.stockHealth} />
            {canWrite && <EditProductModal product={product} />}
          </div>
        }
      />

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs font-medium uppercase tracking-[0.06em] text-slate-500">
            Unit Price
          </p>
          <p className="mt-1.5 text-xl font-semibold text-slate-900 tabular-nums">
            {formatCurrency(product.unitPrice, ctx.user.currency)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium uppercase tracking-[0.06em] text-slate-500">
            Total Available
          </p>
          <p className="mt-1.5 text-xl font-semibold text-emerald-700 tabular-nums">
            {formatNumber(product.totalAvailable)} {product.unit}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium uppercase tracking-[0.06em] text-slate-500">
            Total Reserved
          </p>
          <p className="mt-1.5 text-xl font-semibold text-amber-700 tabular-nums">
            {formatNumber(product.totalReserved)} {product.unit}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium uppercase tracking-[0.06em] text-slate-500">
            Total On Hand / Reorder
          </p>
          <p className="mt-1.5 text-xl font-semibold text-slate-900 tabular-nums">
            {formatNumber(product.totalOnHand)}{' '}
            <span className="text-sm font-normal text-slate-500">
              / min {formatNumber(product.reorderLevel)}
            </span>
          </p>
        </Card>
      </section>

      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Stock by Warehouse</CardTitle>
            <CardDescription>
              Available = On-Hand − Reserved. Reservations never exceed On-Hand.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {product.warehouses.map((wh) => (
              <div
                key={wh.warehouseId}
                className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {wh.warehouseName}
                    </p>
                    <p className="text-xs text-slate-500">{wh.city}</p>
                  </div>
                  <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 font-mono text-xs text-slate-700">
                    {wh.warehouseCode}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
                  <div className="rounded-lg bg-white p-2.5 border border-slate-200">
                    <p className="text-[11px] font-medium text-slate-500">Available</p>
                    <p className="mt-0.5 text-lg font-semibold text-emerald-700">
                      {formatNumber(wh.available)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-white p-2.5 border border-slate-200">
                    <p className="text-[11px] font-medium text-slate-500">Reserved</p>
                    <p className="mt-0.5 text-lg font-semibold text-amber-700">
                      {formatNumber(wh.reserved)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-white p-2.5 border border-slate-200">
                    <p className="text-[11px] font-medium text-slate-500">On Hand</p>
                    <p className="mt-0.5 text-lg font-semibold text-slate-900">
                      {formatNumber(wh.onHand)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Manual Stock Adjustment</CardTitle>
            <CardDescription>
              {canAdjust
                ? 'Atomic MongoDB transaction recording an append-only audit entry.'
                : 'Read-only view. Only Admin users can adjust warehouse stock.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {canAdjust ? (
              <AdjustStockForm
                productId={product.id}
                warehouses={product.warehouses}
              />
            ) : (
              <p className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-6 text-sm text-slate-600">
                Your role ({ctx.user.role}) has view-only access to warehouse stock.
                Contact a company Admin to post restocks or write-offs.
              </p>
            )}
          </CardContent>
        </Card>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold tracking-tight text-slate-900">
            Recent Stock History
          </h2>
          <Link
            href={`/inventory/history?productId=${product.id}`}
            className="text-xs font-medium text-indigo-600 hover:underline"
          >
            View full ledger →
          </Link>
        </div>
        <MovementTable movements={product.recentMovements} showProduct={false} />
      </section>
    </div>
  );
}
