import Link from 'next/link';
import {
  HiOutlineArchiveBox,
  HiOutlineBuildingStorefront,
  HiOutlineClipboardDocumentList,
  HiOutlineShieldCheck,
  HiOutlineUsers,
  HiOutlineArrowRight,
} from 'react-icons/hi2';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shared/PageHeader';
import { DashboardStatCard } from '@/components/shared/DashboardStatCard';
import { RoleBadge } from '@/components/shared/StatusBadge';
import { requirePageAuth } from '@/lib/auth/session';
import { getTenantOverview } from '@/lib/dal/tenant';
import { checkTransactionSupport } from '@/lib/db/client';
import { ROLE_LABELS, ROLE_PERMISSIONS } from '@/lib/permissions/permissions';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const ctx = await requirePageAuth('dashboard:read');
  const [overview, dbStatus] = await Promise.all([
    getTenantOverview(ctx.tenantId),
    checkTransactionSupport(),
  ]);
  const permissions = ROLE_PERMISSIONS[ctx.user.role];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Suite Home · Live Tenant Overview"
        title={`Welcome back, ${ctx.user.name}`}
        description={`${overview.company.name} — ${overview.company.tagline}`}
        actions={
          <>
            <Button asChild variant="outline" size="sm">
              <Link href="/inventory">Open Inventory</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/orders">
                Open Orders
                <HiOutlineArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </>
        }
      />

      <section
        aria-label="Workspace counts"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <DashboardStatCard
          label="Warehouses"
          value={overview.counts.warehouses}
          helper="Active tenant fulfillment hubs"
          icon={<HiOutlineBuildingStorefront />}
          tone="default"
        />
        <DashboardStatCard
          label="Products"
          value={overview.counts.products}
          helper="SKUs seeded in Checkpoint 2"
          icon={<HiOutlineArchiveBox />}
          tone="info"
        />
        <DashboardStatCard
          label="Orders"
          value={overview.counts.orders}
          helper="Orders seeded in Checkpoint 3"
          icon={<HiOutlineClipboardDocumentList />}
          tone="warning"
        />
        <DashboardStatCard
          label="Team Members"
          value={overview.counts.teamMembers}
          helper="Active RBAC accounts"
          icon={<HiOutlineUsers />}
          tone="success"
        />
      </section>

      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Tenant Warehouses</CardTitle>
              <Badge variant={dbStatus.supportsTransactions ? 'success' : 'danger'}>
                {dbStatus.supportsTransactions ? 'ACID TX Ready' : 'No TX Support'}
              </Badge>
            </div>
            <CardDescription>
              Isolated strictly to tenant{' '}
              <span className="font-mono text-xs text-slate-700">
                {overview.company.slug}
              </span>{' '}
              ({dbStatus.topology}).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {overview.warehouses.map((wh) => (
              <div
                key={wh.id}
                className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">
                    {wh.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {wh.city}, {wh.state}
                  </p>
                </div>
                <span className="rounded-md bg-white px-2.5 py-1 font-mono text-xs font-medium text-slate-700 border border-slate-200">
                  {wh.code}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2">
                <HiOutlineShieldCheck className="h-5 w-5 text-indigo-600" />
                Active Session Permissions
              </CardTitle>
              <RoleBadge role={ctx.user.role} />
            </div>
            <CardDescription>
              Re-verified from MongoDB for {ROLE_LABELS[ctx.user.role]} on every
              protected request.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {permissions.map((perm) => (
                <span
                  key={perm}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[11px] text-slate-700"
                >
                  {perm}
                </span>
              ))}
            </div>
            <p className="mt-4 text-xs text-slate-500">
              Live sales KPIs, pending order value, low-stock alerts, and top
              product analytics arrive in Checkpoint 4 once Inventory &amp; Orders
              are seeded.
            </p>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
