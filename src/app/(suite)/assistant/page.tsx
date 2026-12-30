import Link from 'next/link';
import { HiOutlineSparkles } from 'react-icons/hi2';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageHeader } from '@/components/shared/PageHeader';
import { requirePageAuth } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export default async function AssistantPlaceholderPage() {
  const ctx = await requirePageAuth('assistant:query');

  return (
    <div>
      <PageHeader
        eyebrow={`AI Assistant · ${ctx.user.tenantName}`}
        title="Operations AI Assistant"
        description="Data-grounded streaming chat powered by OpenRouter free-tier models with tenant & role enforcement."
      />
      <EmptyState
        icon={<HiOutlineSparkles />}
        title="Scheduled for Checkpoint 6"
        description="The streaming OpenRouter AI assistant, allowlisted MongoDB analytics queries, token usage logger, and deterministic DB fallback will be built in Checkpoint 6."
        action={
          <Button asChild variant="outline">
            <Link href="/dashboard">Back to Dashboard</Link>
          </Button>
        }
      />
    </div>
  );
}
