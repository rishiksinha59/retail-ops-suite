import Link from 'next/link';
import { HiOutlineClipboardDocumentList } from 'react-icons/hi2';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageHeader } from '@/components/shared/PageHeader';
import { requirePageAuth } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export default async function OrdersPlaceholderPage() {
  const ctx = await requirePageAuth('order:read');

  return (
    <div>
      <PageHeader
        eyebrow={`Orders · ${ctx.user.tenantName}`}
        title="Orders App"
        description="Retail store customers, multi-item orders, status timeline, and ACID transactional stock reservations."
      />
      <EmptyState
        icon={<HiOutlineClipboardDocumentList />}
        title="Scheduled for Checkpoint 3"
        description="The Orders module (1,100+ seeded orders per company, Draft → Delivered workflow, atomic stock reservations, and concurrency integration tests) will follow Checkpoint 2."
        action={
          <Button asChild variant="outline">
            <Link href="/dashboard">Back to Dashboard</Link>
          </Button>
        }
      />
    </div>
  );
}
