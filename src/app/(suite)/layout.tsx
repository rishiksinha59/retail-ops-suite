import type { ReactNode } from 'react';
import { requirePageAuth } from '@/lib/auth/session';
import { SuiteShell } from '@/components/shared/SuiteShell';

export const dynamic = 'force-dynamic';

export default async function SuiteLayout({
  children,
}: {
  children: ReactNode;
}) {
  const ctx = await requirePageAuth();
  return <SuiteShell user={ctx.user}>{children}</SuiteShell>;
}
