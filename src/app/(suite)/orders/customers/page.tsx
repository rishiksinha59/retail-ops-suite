import Link from 'next/link';
import { HiOutlineArrowLeft, HiOutlineBuildingStorefront } from 'react-icons/hi2';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shared/PageHeader';
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable';
import { EmptyState } from '@/components/shared/EmptyState';
import { CreateCustomerModal } from '@/components/orders/CreateCustomerModal';
import { requirePageAuth } from '@/lib/auth/session';
import { hasPermission } from '@/lib/permissions/permissions';
import { listCustomers } from '@/services/orders/order-queries';
import type { CustomerItem } from '@/types/orders';

export const dynamic = 'force-dynamic';

export default async function CustomersPage() {
  const ctx = await requirePageAuth('customer:read');
  const customers = await listCustomers(ctx.tenantId);
  const canWrite = hasPermission(ctx.user.role, 'customer:write');

  const columns: DataTableColumn<CustomerItem>[] = [
    {
      id: 'code',
      header: 'Code',
      cell: (c) => (
        <span className="font-mono text-xs text-slate-600">{c.code}</span>
      ),
    },
    {
      id: 'name',
      header: 'Store Name',
      cell: (c) => <span className="font-medium text-slate-900">{c.name}</span>,
    },
    {
      id: 'contact',
      header: 'Contact',
      cell: (c) => (
        <div className="flex flex-col text-xs">
          <span className="text-slate-800">{c.contactName}</span>
          <span className="text-slate-500">{c.email}</span>
        </div>
      ),
    },
    {
      id: 'phone',
      header: 'Phone',
      cell: (c) => <span className="text-xs text-slate-600 tabular-nums">{c.phone}</span>,
    },
    {
      id: 'location',
      header: 'Location',
      cell: (c) => (
        <span className="text-xs text-slate-700">
          {c.city}, {c.state}
        </span>
      ),
    },
  ];

  return (
    <div>
      <div className="mb-3">
        <Button asChild variant="ghost" size="sm" className="-ml-2 text-slate-600">
          <Link href="/orders">
            <HiOutlineArrowLeft className="h-4 w-4" />
            Back to Orders
          </Link>
        </Button>
      </div>

      <PageHeader
        eyebrow={`Customers · ${ctx.user.tenantName}`}
        title="Retail Store Customers"
        description={`${customers.length} active B2B retail store accounts for this company.`}
        actions={canWrite ? <CreateCustomerModal /> : undefined}
      />

      <DataTable
        caption="Tenant retail store customers"
        columns={columns}
        rows={customers}
        getRowKey={(c) => c.id}
        emptyState={
          <EmptyState
            icon={<HiOutlineBuildingStorefront />}
            title="No customers yet"
            description="Add a retail store customer to start placing multi-product orders."
          />
        }
      />
    </div>
  );
}
