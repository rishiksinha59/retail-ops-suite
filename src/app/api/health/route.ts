import { checkTransactionSupport } from '@/lib/db/client';
import { jsonError, jsonOk } from '@/lib/utils/http';

export async function GET() {
  try {
    const dbStatus = await checkTransactionSupport();
    return jsonOk({
      status: 'ok',
      service: 'cadence-retail-ops-suite',
      database: dbStatus,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return jsonError(error);
  }
}
