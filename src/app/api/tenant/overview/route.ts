import { requireAuthContext } from '@/lib/auth/session';
import { getTenantOverview } from '@/lib/dal/tenant';
import { jsonError, jsonOk } from '@/lib/utils/http';

export async function GET() {
  try {
    const ctx = await requireAuthContext('dashboard:read');
    const overview = await getTenantOverview(ctx.tenantId);
    return jsonOk({
      user: ctx.user,
      overview,
    });
  } catch (error) {
    return jsonError(error);
  }
}
