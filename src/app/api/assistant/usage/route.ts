import { requireAuthContext } from '@/lib/auth/session';
import { jsonError, jsonOk } from '@/lib/utils/http';
import { listAiUsageLogs } from '@/services/assistant/usage-logger';

export async function GET() {
  try {
    const ctx = await requireAuthContext('ai:usage:read');
    const logs = await listAiUsageLogs(ctx, 20);
    return jsonOk(logs);
  } catch (error) {
    return jsonError(error);
  }
}
