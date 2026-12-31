import Link from 'next/link';
import {
  HiOutlineArchiveBox,
  HiOutlineArrowRight,
  HiOutlineBanknotes,
  HiOutlineClipboardDocumentList,
  HiOutlineExclamationTriangle,
  HiOutlineSparkles,
} from 'react-icons/hi2';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shared/PageHeader';
import { DashboardStatCard } from '@/components/shared/DashboardStatCard';
import { OrderStatusBadge } from '@/components/shared/StatusBadge';
import { OrderTrendChart } from '@/components/dashboard/OrderTrendChart';
import { StatusBreakdownChart } from '@/components/dashboard/StatusBreakdownChart';
import { requirePageAuth } from '@/lib/auth/session';
import { getDashboardMetrics } from '@/services/analytics/analytics-service';
import { formatCurrency, formatDateTime, formatNumber } from '@/lib/utils/format';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const ctx = await requirePageAuth('dashboard:read');
  const metrics = await getDashboardMetrics(ctx.tenantId, ctx.user.role);
  const { kpis } = metrics;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Live Operations · ${ctx.user.tenantName}`}
        title={`Welcome back, ${ctx.user.name}`}
        description="Real-time MongoDB aggregations across orders, multi-warehouse stock, and active reservations."
        actions={
          <>
            <Button asChild variant="outline" size="sm">
              <Link href="/assistant">
                <HiOutlineSparkles className="h-4 w-4 text-indigo-600" />
                Ask AI
              </Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/orders">
                Manage Orders
                <HiOutlineArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </>
        }
      />

      <section
        aria-label="Key operational metrics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <DashboardStatCard
          label="Total Order Value"
          value={formatCurrency(kpis.totalOrderValue, ctx.user.currency)}
          helper={`${formatNumber(kpis.totalOrders)} orders · ${formatCurrency(kpis.deliveredValue, ctx.user.currency)} delivered`}
          icon={<HiOutlineBanknotes />}
          tone="default"
        />
        <DashboardStatCard
          label="Pending Approvals"
          value={formatNumber(kpis.pendingOrdersCount)}
          helper={`${formatCurrency(kpis.pendingOrdersValue, ctx.user.currency)} · ${kpis.pendingAbove50kCount} above ₹50k`}
          icon={<HiOutlineClipboardDocumentList />}
          tone="warning"
        />
        <DashboardStatCard
          label="Low / Out of Stock"
          value={`${kpis.lowStockCount} / ${kpis.outOfStockCount}`}
          helper="SKUs at or below reorder threshold"
          icon={<HiOutlineExclamationTriangle />}
          tone={kpis.outOfStockCount > 0 ? 'danger' : 'warning'}
        />
        <DashboardStatCard
          label="Available / Reserved"
          value={formatNumber(kpis.totalAvailableUnits)}
          helper={`${formatNumber(kpis.totalReservedUnits)} units actively reserved`}
          icon={<HiOutlineArchiveBox />}
          tone="success"
        />
      </section>

      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>30-Day Order Value Trend</CardTitle>
            <CardDescription>Excludes rejected and cancelled orders.</CardDescription>
          </CardHeader>
          <CardContent>
            <OrderTrendChart data={metrics.trend30d} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Orders by Fulfillment Status</CardTitle>
            <CardDescription>Live distribution across all order stages.</CardDescription>
          </CardHeader>
          <CardContent>
            <StatusBreakdownChart data={metrics.ordersByStatus} />
          </CardContent>
        </Card>
      </section>

      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Warehouse Stock Summary</CardTitle>
            <CardDescription>Available vs reserved capacity per fulfillment hub.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {metrics.warehouseSummary.map((wh) => {
              const reservedPct =
                wh.onHand > 0 ? Math.min(100, Math.round((wh.reserved / wh.onHand) * 100)) : 0;
              return (
                <div
                  key={wh.warehouseId}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{wh.name}</p>
                      <p className="text-xs text-slate-500">
                        {wh.city} · Est. stock value {formatCurrency(wh.inventoryValue, ctx.user.currency)}
                      </p>
                    </div>
                    <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 font-mono text-xs text-slate-700">
                      {wh.code}
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-xs tabular-nums">
                    <div>
                      <span className="text-slate-500">Available</span>
                      <p className="font-semibold text-emerald-700">{formatNumber(wh.available)}</p>
                    </div>
                    <div>
                      <span className="text-slate-500">Reserved</span>
                      <p className="font-semibold text-amber-700">{formatNumber(wh.reserved)}</p>
                    </div>
                    <div>
                      <span className="text-slate-500">On Hand</span>
                      <p className="font-semibold text-slate-900">{formatNumber(wh.onHand)}</p>
                    </div>
                  </div>
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-amber-500 transition-all"
                      style={{ width: `${reservedPct}%` }}
                      aria-label={`${reservedPct}% reserved`}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Low-Stock Watchlist</CardTitle>
              <CardDescription>SKUs needing replenishment first.</CardDescription>
            </div>
            <Link
              href="/inventory?stockStatus=attention"
              className="text-xs font-medium text-indigo-600 hover:underline"
            >
              View all →
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {metrics.lowStockWatchlist.map((item) => (
              <Link
                key={item.productId}
                href={`/inventory/${item.productId}`}
                className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2.5 transition-colors hover:bg-slate-50"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">{item.name}</p>
                  <p className="font-mono text-xs text-slate-500">
                    {item.sku} · Reorder {item.reorderLevel}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${
                    item.available <= 0
                      ? 'bg-red-50 text-red-700'
                      : 'bg-amber-50 text-amber-800'
                  }`}
                >
                  {item.available <= 0 ? 'Out of stock' : `${item.available} avail`}
                </span>
              </Link>
            ))}
          </CardContent>
        </Card>
      </section>

      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Top Selling Products</CardTitle>
            <CardDescription>Ranked by approved &amp; fulfilled order revenue.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {metrics.topProducts.map((p) => (
              <Link
                key={p.productId}
                href={`/inventory/${p.productId}`}
                className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2.5 transition-colors hover:bg-slate-50"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">{p.name}</p>
                  <p className="font-mono text-xs text-slate-500">
                    {p.sku} · {formatNumber(p.unitsSold)} units
                  </p>
                </div>
                <span className="shrink-0 text-sm font-semibold text-slate-900 tabular-nums">
                  {formatCurrency(p.revenue, ctx.user.currency)}
                </span>
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Recent Orders</CardTitle>
              <CardDescription>
                {ctx.user.role === 'WAREHOUSE'
                  ? 'Latest fulfillment orders visible to Warehouse.'
                  : 'Latest retail orders across your company.'}
              </CardDescription>
            </div>
            <Link href="/orders" className="text-xs font-medium text-indigo-600 hover:underline">
              View all →
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {metrics.recentOrders.map((o) => (
              <Link
                key={o.id}
                href={`/orders/${o.id}`}
                className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2.5 transition-colors hover:bg-slate-50"
              >
                <div className="min-w-0">
                  <p className="font-mono text-xs font-semibold text-indigo-700">
                    {o.orderNumber}
                  </p>
                  <p className="truncate text-xs text-slate-600">
                    {o.customerName} · {formatDateTime(o.createdAt)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="text-xs font-semibold text-slate-900 tabular-nums">
                    {formatCurrency(o.totalAmount, ctx.user.currency)}
                  </span>
                  <OrderStatusBadge status={o.status} />
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
