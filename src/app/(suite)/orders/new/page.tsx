import Link from 'next/link';
import { HiOutlineArrowLeft } from 'react-icons/hi2';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shared/PageHeader';
import { NewOrderForm, type OrderableProduct } from '@/components/orders/NewOrderForm';
import { requirePageAuth } from '@/lib/auth/session';
import { listTenantWarehouses } from '@/lib/dal/tenant';
import { listCustomers } from '@/services/orders/order-queries';
import { listProducts } from '@/services/inventory/inventory-queries';

export const dynamic = 'force-dynamic';

export default async function NewOrderPage() {
  const ctx = await requirePageAuth('order:create');

  const [customers, warehouses, catalog] = await Promise.all([
    listCustomers(ctx.tenantId),
    listTenantWarehouses(ctx.tenantId),
    listProducts(ctx.tenantId, {
      search: '',
      category: '',
      warehouseId: '',
      stockStatus: 'all',
      sortBy: 'sku',
      sortDir: 'asc',
      page: 1,
      pageSize: 100,
    }),
  ]);

  const products: OrderableProduct[] = catalog.items.map((p) => {
    const stockByWarehouse: Record<string, number> = {};
    for (const w of p.warehouses) {
      stockByWarehouse[w.warehouseId] = w.available;
    }
    return {
      id: p.id,
      sku: p.sku,
      name: p.name,
      unitPrice: p.unitPrice,
      stockByWarehouse,
    };
  });

  return (
    <div className="space-y-4">
      <Button asChild variant="ghost" size="sm" className="-ml-2 text-slate-600">
        <Link href="/orders">
          <HiOutlineArrowLeft className="h-4 w-4" />
          Back to Orders
        </Link>
      </Button>

      <PageHeader
        eyebrow={`New Order · ${ctx.user.tenantName}`}
        title="Create Retail Order"
        description="Save as Draft or submit directly for Admin approval. Stock is reserved only when an Admin approves the order."
      />

      <NewOrderForm
        customers={customers}
        warehouses={warehouses}
        products={products}
        currency={ctx.user.currency}
      />
    </div>
  );
}
