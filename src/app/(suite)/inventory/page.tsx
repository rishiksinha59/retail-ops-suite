import Link from 'next/link';
import { HiOutlineArchiveBox } from 'react-icons/hi2';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageHeader } from '@/components/shared/PageHeader';
import { requirePageAuth } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export default async function InventoryPlaceholderPage() {
  const ctx = await requirePageAuth('inventory:read');

  return (
    <div>
      <PageHeader
        eyebrow={`Inventory · ${ctx.user.tenantName}`}
        title="Inventory App"
        description="Products, SKU catalog, multi-warehouse available vs reserved stock, and append-only stock movement ledger."
      />
      <EmptyState
        icon={<HiOutlineArchiveBox />}
        title="Scheduled for Checkpoint 2"
        description="The Inventory module (250+ seeded products per company, warehouse breakdown, adjustments, and server-side search/filter/pagination) will be built in the next checkpoint after you approve Checkpoint 1."
        action={
          <Button asChild variant="outline">
            <Link href="/dashboard">Back to Dashboard</Link>
          </Button>
        }
      />
    </div>
  );
}
