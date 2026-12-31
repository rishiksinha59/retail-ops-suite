import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { getDb } from '@/lib/db/client';
import { getCollections } from '@/lib/db/collections';
import { requirePermission } from '@/lib/permissions/permissions';
import { AppError } from '@/lib/utils/errors';
import type { AuthContext } from '@/types/auth';
import type { Permission } from '@/types/domain';
import { auth } from './auth';

export const getAuthContext = cache(async (): Promise<AuthContext | null> => {
  const session = await auth();
  const sessionUserId = session?.user?.id;
  const sessionTenantId = session?.user?.tenantId;

  if (!sessionUserId || !sessionTenantId) {
    return null;
  }

  const db = await getDb();
  const cols = getCollections(db);

  // Re-verify active membership, role, and tenant directly from MongoDB so stale JWTs cannot escalate access.
  // Wrapped in React.cache() so SuiteLayout + page Server Components share one DB lookup per HTTP request.
  const user = await cols.users.findOne(
    { _id: sessionUserId, tenantId: sessionTenantId, isActive: true },
    {
      projection: {
        _id: 1,
        email: 1,
        name: 1,
        role: 1,
        tenantId: 1,
      },
    }
  );
  if (!user) {
    return null;
  }

  const company = await cols.companies.findOne(
    { _id: user.tenantId },
    { projection: { _id: 1, name: 1, slug: 1, currency: 1 } }
  );
  if (!company) {
    return null;
  }

  return {
    tenantId: company._id,
    user: {
      id: user._id,
      email: user.email,
      name: user.name,
      role: user.role,
      tenantId: company._id,
      tenantName: company.name,
      tenantSlug: company.slug,
      currency: company.currency,
    },
  };
});

export async function requireAuthContext(
  permission?: Permission
): Promise<AuthContext> {
  const ctx = await getAuthContext();
  if (!ctx) {
    throw new AppError('Authentication required.', 401, 'UNAUTHENTICATED');
  }
  if (permission) {
    requirePermission(ctx, permission);
  }
  return ctx;
}

export async function requirePageAuth(
  permission?: Permission
): Promise<AuthContext> {
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect('/login');
  }
  if (permission) {
    requirePermission(ctx, permission);
  }
  return ctx;
}
