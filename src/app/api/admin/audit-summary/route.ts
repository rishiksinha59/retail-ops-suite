import { requireAuthContext } from '@/lib/auth/session';
import { getDb } from '@/lib/db/client';
import { getCollections } from '@/lib/db/collections';
import { jsonError, jsonOk } from '@/lib/utils/http';

export async function GET() {
  try {
    const ctx = await requireAuthContext('inventory:write');
    const db = await getDb();
    const cols = getCollections(db);

    const [users, stockMovements, orderEvents, aiUsageLogs] = await Promise.all([
      cols.users
        .find(
          { tenantId: ctx.tenantId },
          { projection: { _id: 1, name: 1, email: 1, role: 1, isActive: 1 } }
        )
        .sort({ role: 1, email: 1 })
        .toArray(),
      cols.stockMovements.countDocuments({ tenantId: ctx.tenantId }),
      cols.orderEvents.countDocuments({ tenantId: ctx.tenantId }),
      cols.aiUsageLogs.countDocuments({ tenantId: ctx.tenantId }),
    ]);

    return jsonOk({
      tenantId: ctx.tenantId,
      team: users.map((u) => ({
        id: u._id,
        name: u.name,
        email: u.email,
        role: u.role,
        isActive: u.isActive,
      })),
      auditCounts: {
        stockMovements,
        orderEvents,
        aiUsageLogs,
      },
    });
  } catch (error) {
    return jsonError(error);
  }
}
