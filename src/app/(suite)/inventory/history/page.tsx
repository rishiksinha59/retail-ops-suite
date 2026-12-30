import Link from 'next/link';
import { HiOutlineArrowLeft } from 'react-icons/hi2';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shared/PageHeader';
import { Pagination } from '@/components/shared/Pagination';
import { MovementTable } from '@/components/inventory/MovementTable';
import { HistoryToolbar } from '@/components/inventory/HistoryToolbar';
import { requirePageAuth } from '@/lib/auth/session';
import { listTenantWarehouses } from '@/lib/dal/tenant';
import { movementQuerySchema } from '@/lib/validation/inventory';
import { listStockMovements } from '@/services/inventory/movement-queries';
import { formatNumber } from '@/lib/utils/format';

export const dynamic = 'force-dynamic';

export default async function StockHistoryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requirePageAuth('inventory:read');
  const raw = await searchParams;
  const normalized: Record<string, string> = {};
  for (const [key, val] of Object.entries(raw)) {
    if (typeof val === 'string') normalized[key] = val;
  }

  const parsed = movementQuerySchema.safeParse(normalized);
  const query = parsed.success
    ? parsed.data
    : {
        page: 1,
        pageSize: 25,
        productId: '',
        warehouseId: '',
        movementType: 'all' as const,
      };

  const [result, warehouses] = await Promise.all([
    listStockMovements(ctx.tenantId, query),
    listTenantWarehouses(ctx.tenantId),
  ]);

  const buildPageHref = (targetPage: number) => {
    const params = new URLSearchParams();
    if (query.productId) params.set('productId', query.productId);
    if (query.warehouseId) params.set('warehouseId', query.warehouseId);
    if (query.movementType !== 'all') params.set('movementType', query.movementType);
    params.set('page', String(targetPage));
    return `/inventory/history?${params.toString()}`;
  };

  return (
    <div>
      <div className="mb-3">
        <Button asChild variant="ghost" size="sm" className="-ml-2 text-slate-600">
          <Link href="/inventory">
            <HiOutlineArrowLeft className="h-4 w-4" />
            Back to Inventory
          </Link>
        </Button>
      </div>

      <PageHeader
        eyebrow={`Audit Ledger · ${ctx.user.tenantName}`}
        title="Stock Movement History"
        description={`${formatNumber(result.total)} immutable ledger entries recording who changed stock, when, why, and by how many units.`}
      />

      <HistoryToolbar
        warehouses={warehouses}
        initialWarehouseId={query.warehouseId}
        initialType={query.movementType}
      />

      <MovementTable movements={result.items} showProduct />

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
