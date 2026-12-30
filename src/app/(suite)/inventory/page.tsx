import Link from 'next/link';
import {
  HiOutlineArchiveBox,
  HiOutlineArrowRight,
  HiOutlineClock,
} from 'react-icons/hi2';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shared/PageHeader';
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable';
import { EmptyState } from '@/components/shared/EmptyState';
import { Pagination } from '@/components/shared/Pagination';
import { InventoryToolbar } from '@/components/inventory/InventoryToolbar';
import { CreateProductModal } from '@/components/inventory/CreateProductModal';
import { StockHealthBadge } from '@/components/inventory/StockHealthBadge';
import { requirePageAuth } from '@/lib/auth/session';
import { listTenantWarehouses } from '@/lib/dal/tenant';
import { hasPermission } from '@/lib/permissions/permissions';
import { inventoryQuerySchema } from '@/lib/validation/inventory';
import {
  listProductCategories,
  listProducts,
} from '@/services/inventory/inventory-queries';
import { formatCurrency, formatNumber } from '@/lib/utils/format';
import type { ProductListItem } from '@/types/inventory';

export const dynamic = 'force-dynamic';

export default async function InventoryPage({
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

  const parsed = inventoryQuerySchema.safeParse(normalized);
  const query = parsed.success
    ? parsed.data
    : {
        page: 1,
        pageSize: 20,
        search: '',
        category: '',
        warehouseId: '',
        stockStatus: 'all' as const,
        sortBy: 'sku' as const,
        sortDir: 'asc' as const,
      };

  const [result, warehouses, categories] = await Promise.all([
    listProducts(ctx.tenantId, query),
    listTenantWarehouses(ctx.tenantId),
    listProductCategories(ctx.tenantId),
  ]);

  const canWrite = hasPermission(ctx.user.role, 'inventory:write');

  const buildPageHref = (targetPage: number) => {
    const params = new URLSearchParams();
    if (query.search) params.set('search', query.search);
    if (query.category && query.category !== 'all') params.set('category', query.category);
    if (query.warehouseId && query.warehouseId !== 'all') {
      params.set('warehouseId', query.warehouseId);
    }
    if (query.stockStatus !== 'all') params.set('stockStatus', query.stockStatus);
    if (query.sortBy !== 'sku') params.set('sortBy', query.sortBy);
    if (query.sortDir !== 'asc') params.set('sortDir', query.sortDir);
    params.set('page', String(targetPage));
    return `/inventory?${params.toString()}`;
  };

  const columns: DataTableColumn<ProductListItem>[] = [
    {
      id: 'product',
      header: 'Product / SKU',
      cell: (p) => (
        <Link href={`/inventory/${p.id}`} className="group block min-w-[190px]">
          <p className="font-medium text-slate-900 group-hover:text-indigo-700">
            {p.name}
          </p>
          <p className="mt-0.5 font-mono text-xs text-slate-500">{p.sku}</p>
        </Link>
      ),
    },
    {
      id: 'category',
      header: 'Category',
      cell: (p) => (
        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
          {p.category}
        </span>
      ),
    },
    {
      id: 'price',
      header: 'Unit Price',
      align: 'right',
      cell: (p) => (
        <span className="font-medium text-slate-900 tabular-nums whitespace-nowrap">
          {formatCurrency(p.unitPrice, ctx.user.currency)}
        </span>
      ),
    },
    {
      id: 'warehouses',
      header: 'Warehouse Stock (Avail / Res)',
      cell: (p) => (
        <div className="flex flex-col gap-1 min-w-[190px]">
          {p.warehouses.map((w) => (
            <div
              key={w.warehouseId}
              className="flex items-center justify-between gap-2 text-xs tabular-nums"
            >
              <span className="font-mono text-[11px] font-medium text-slate-500">
                {w.warehouseCode}
              </span>
              <span>
                <span className="font-semibold text-emerald-700">
                  {formatNumber(w.available)}
                </span>
                <span className="text-slate-400"> avail</span>
                <span className="mx-1 text-slate-300">·</span>
                <span className="font-medium text-amber-700">
                  {formatNumber(w.reserved)}
                </span>
                <span className="text-slate-400"> res</span>
              </span>
            </div>
          ))}
        </div>
      ),
    },
    {
      id: 'reorder',
      header: 'Reorder At',
      align: 'right',
      cell: (p) => (
        <span className="text-xs text-slate-600 tabular-nums">
          {formatNumber(p.reorderLevel)} {p.unit}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      cell: (p) => <StockHealthBadge health={p.stockHealth} />,
    },
    {
      id: 'action',
      header: '',
      align: 'right',
      cell: (p) => (
        <Link
          href={`/inventory/${p.id}`}
          className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-indigo-600 hover:text-indigo-800"
        >
          Details
          <HiOutlineArrowRight className="h-3.5 w-3.5" />
        </Link>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        eyebrow={`Inventory · ${ctx.user.tenantName}`}
        title="Product Catalog & Stock"
        description={`${formatNumber(result.total)} matching SKUs across ${warehouses.length} tenant warehouses. Available stock is always computed as On-Hand minus Reserved.`}
        actions={
          <>
            <Button asChild variant="outline" size="sm">
              <Link href="/inventory/history">
                <HiOutlineClock className="h-4 w-4" />
                Stock history
              </Link>
            </Button>
            {canWrite && (
              <CreateProductModal warehouses={warehouses} categories={categories} />
            )}
          </>
        }
      />

      <InventoryToolbar
        categories={categories}
        warehouses={warehouses}
        initialSearch={query.search}
        initialCategory={query.category}
        initialWarehouseId={query.warehouseId}
        initialStatus={query.stockStatus}
        initialSortBy={query.sortBy}
        initialSortDir={query.sortDir}
      />

      <DataTable
        caption="Tenant inventory products and warehouse stock"
        columns={columns}
        rows={result.items}
        getRowKey={(p) => p.id}
        emptyState={
          <EmptyState
            icon={<HiOutlineArchiveBox />}
            title="No matching products"
            description="Try adjusting your search query or clearing the warehouse, category, and stock status filters."
            action={
              <Button asChild variant="outline" size="sm">
                <Link href="/inventory">Clear all filters</Link>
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
