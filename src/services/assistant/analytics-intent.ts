import 'server-only';
import { getDb } from '@/lib/db/client';
import { getCollections } from '@/lib/db/collections';
import { formatCurrency, formatNumber } from '@/lib/utils/format';
import {
  getLowStockProducts,
  getTopSellingProducts,
  getWarehouseStockSummary,
} from '@/services/analytics/analytics-queries';
import { WAREHOUSE_VISIBLE_STATUSES } from '@/services/orders/order-rules';
import type { AuthContext } from '@/types/auth';
import type { AssistantIntent, GroundedTable } from '@/types/assistant';
import type { OrderStatus } from '@/types/domain';

export const SAMPLE_ASSISTANT_QUESTIONS: readonly string[] = [
  'Which products will run out first?',
  'Show pending orders above 50,000',
  'Which products have low stock?',
  'Show stock across warehouses',
  'Which products are selling the most?',
  'How many orders are awaiting approval?',
];

export interface IntentExecutionResult {
  intent: AssistantIntent;
  groundedSummary: string;
  groundedContextJson: string;
  table: GroundedTable | null;
  restricted?: boolean;
}

export function classifyIntent(question: string): {
  intent: AssistantIntent;
  threshold?: number;
} {
  const q = question.trim().toLowerCase();

  if (/^(hi|hello|hey|good morning|good afternoon|good evening|help|what can you do)[!?. ]*$/.test(q)) {
    return { intent: 'UNSUPPORTED' };
  }

  if (/(run out|stockout|deplet|empty first|earliest shortage|run low first)/.test(q)) {
    return { intent: 'STOCKOUT_RISK' };
  }
  if (/(pending|submitted|awaiting approval)/.test(q) && /(above|over|more than|>|greater)/.test(q)) {
    const match = q.replace(/,/g, '').match(/(\d+(?:\.\d+)?)\s*(k)?/);
    const raw = match ? Number(match[1]) * (match[2] === 'k' ? 1000 : 1) : 50_000;
    return { intent: 'PENDING_ABOVE', threshold: Number.isFinite(raw) && raw > 0 ? raw : 50_000 };
  }
  if (/(low stock|reorder|below reorder|shortage|running low)/.test(q)) {
    return { intent: 'LOW_STOCK' };
  }
  if (/(warehouse|hub|depot|location|across warehouses)/.test(q)) {
    return { intent: 'WAREHOUSE_STOCK' };
  }
  if (/(selling|top product|best seller|most popular|revenue)/.test(q)) {
    return { intent: 'TOP_PRODUCTS' };
  }
  if (/(how many|awaiting approval|pending|order summary|order status|orders by status|draft)/.test(q)) {
    return { intent: 'ORDER_SUMMARY' };
  }

  return { intent: 'UNSUPPORTED' };
}

export async function executeGroundedIntent(
  ctx: AuthContext,
  question: string
): Promise<IntentExecutionResult> {
  const { intent, threshold = 50_000 } = classifyIntent(question);
  const cols = getCollections(await getDb());

  if (intent === 'STOCKOUT_RISK' || intent === 'LOW_STOCK') {
    const items = await getLowStockProducts(ctx.tenantId, 8);
    if (items.length === 0) {
      return {
        intent,
        groundedSummary: `Good news: zero products for ${ctx.user.tenantName} are currently at or below their reorder level.`,
        groundedContextJson: JSON.stringify({ lowStockCount: 0, items: [] }),
        table: null,
      };
    }
    const table: GroundedTable = {
      title:
        intent === 'STOCKOUT_RISK'
          ? 'Products Closest to Stockout (Lowest Available First)'
          : 'Products At or Below Reorder Level',
      columns: ['SKU', 'Product', 'Available', 'Reserved', 'Reorder At'],
      rows: items.map((p) => [
        p.sku,
        p.name,
        formatNumber(p.available),
        formatNumber(p.reserved),
        formatNumber(p.reorderLevel),
      ]),
    };
    const topNames = items
      .slice(0, 3)
      .map((p) => `${p.name} (${p.sku}: ${p.available} avail / reorder ${p.reorderLevel})`)
      .join(', ');
    return {
      intent,
      groundedSummary: `${items.length} products in ${ctx.user.tenantName} need immediate replenishment. Highest risk: ${topNames}.`,
      groundedContextJson: JSON.stringify(items),
      table,
    };
  }

  if (intent === 'PENDING_ABOVE') {
    if (ctx.user.role === 'WAREHOUSE') {
      return {
        intent,
        groundedSummary:
          'Access restricted: Warehouse accounts cannot view unapproved Submitted orders. Try asking about stock across warehouses or low-stock products.',
        groundedContextJson: JSON.stringify({ restricted: true, role: ctx.user.role }),
        table: null,
        restricted: true,
      };
    }
    const orders = await cols.orders
      .find(
        {
          tenantId: ctx.tenantId,
          status: 'SUBMITTED',
          totalAmount: { $gt: threshold },
        },
        {
          projection: {
            _id: 1,
            orderNumber: 1,
            customerName: 1,
            totalAmount: 1,
            status: 1,
            createdAt: 1,
          },
        }
      )
      .sort({ totalAmount: -1 })
      .limit(10)
      .toArray();
    const totalCount = await cols.orders.countDocuments({
      tenantId: ctx.tenantId,
      status: 'SUBMITTED',
      totalAmount: { $gt: threshold },
    });

    const table: GroundedTable | null =
      orders.length > 0
        ? {
            title: `Pending (Submitted) Orders Above ${formatCurrency(threshold, ctx.user.currency)}`,
            columns: ['Order #', 'Customer', 'Value', 'Status'],
            rows: orders.map((o) => [
              o.orderNumber,
              o.customerName,
              formatCurrency(o.totalAmount, ctx.user.currency),
              'SUBMITTED',
            ]),
          }
        : null;

    return {
      intent,
      groundedSummary:
        totalCount === 0
          ? `No pending (Submitted) orders exceed ${formatCurrency(threshold, ctx.user.currency)} for ${ctx.user.tenantName}.`
          : `Found ${totalCount} pending orders above ${formatCurrency(threshold, ctx.user.currency)} for ${ctx.user.tenantName}. Showing the top ${orders.length} by value.`,
      groundedContextJson: JSON.stringify({ threshold, totalCount, orders }),
      table,
    };
  }

  if (intent === 'WAREHOUSE_STOCK') {
    const summary = await getWarehouseStockSummary(ctx.tenantId);
    const table: GroundedTable = {
      title: 'Warehouse Stock Summary',
      columns: ['Code', 'Warehouse', 'Available', 'Reserved', 'On Hand', 'Est. Value'],
      rows: summary.map((w) => [
        w.code,
        w.name,
        formatNumber(w.available),
        formatNumber(w.reserved),
        formatNumber(w.onHand),
        formatCurrency(w.inventoryValue, ctx.user.currency),
      ]),
    };
    const totalAvail = summary.reduce((s, w) => s + w.available, 0);
    const totalRes = summary.reduce((s, w) => s + w.reserved, 0);
    return {
      intent,
      groundedSummary: `${ctx.user.tenantName} currently holds ${formatNumber(totalAvail)} available units and ${formatNumber(totalRes)} reserved units across ${summary.length} active warehouses.`,
      groundedContextJson: JSON.stringify(summary),
      table,
    };
  }

  if (intent === 'TOP_PRODUCTS') {
    const top = await getTopSellingProducts(ctx.tenantId, 8);
    const table: GroundedTable | null =
      top.length > 0
        ? {
            title: 'Top Selling Products (Approved & Fulfilled Revenue)',
            columns: ['SKU', 'Product', 'Units', 'Revenue'],
            rows: top.map((p) => [
              p.sku,
              p.name,
              formatNumber(p.unitsSold),
              formatCurrency(p.revenue, ctx.user.currency),
            ]),
          }
        : null;
    const leader = top[0];
    return {
      intent,
      groundedSummary: leader
        ? `Top seller for ${ctx.user.tenantName} is ${leader.name} (${leader.sku}) with ${formatNumber(leader.unitsSold)} units and ${formatCurrency(leader.revenue, ctx.user.currency)} in approved/fulfilled revenue.`
        : `No approved or fulfilled orders exist yet for ${ctx.user.tenantName}.`,
      groundedContextJson: JSON.stringify(top),
      table,
    };
  }

  if (intent === 'ORDER_SUMMARY') {
    const matchFilter =
      ctx.user.role === 'WAREHOUSE'
        ? { tenantId: ctx.tenantId, status: { $in: [...WAREHOUSE_VISIBLE_STATUSES] } }
        : { tenantId: ctx.tenantId };
    const statusRows = await cols.orders
      .aggregate<{ _id: OrderStatus; count: number; totalValue: number }>([
        { $match: matchFilter },
        { $group: { _id: '$status', count: { $sum: 1 }, totalValue: { $sum: '$totalAmount' } } },
        { $sort: { count: -1 } },
      ])
      .toArray();
    const pendingCount = statusRows.find((r) => r._id === 'SUBMITTED')?.count ?? 0;
    const table: GroundedTable = {
      title: 'Order Breakdown by Status',
      columns: ['Status', 'Orders', 'Total Value'],
      rows: statusRows.map((r) => [
        r._id,
        formatNumber(r.count),
        formatCurrency(r.totalValue, ctx.user.currency),
      ]),
    };
    return {
      intent,
      groundedSummary:
        ctx.user.role === 'WAREHOUSE'
          ? `Warehouse visibility shows ${statusRows.reduce((s, r) => s + r.count, 0)} fulfillment orders (unapproved Draft/Submitted orders are restricted to Sales and Admin).`
          : `There are currently ${formatNumber(pendingCount)} orders awaiting Admin approval (${ctx.user.tenantName}).`,
      groundedContextJson: JSON.stringify(statusRows),
      table,
    };
  }

  return {
    intent: 'UNSUPPORTED',
    groundedSummary:
      'I can answer grounded questions from your live company database. Try asking: "Which products will run out first?", "Show pending orders above 50,000", "Show stock across warehouses", "Which products are selling the most?", or "How many orders are awaiting approval?".',
    groundedContextJson: JSON.stringify({ supported: SAMPLE_ASSISTANT_QUESTIONS }),
    table: null,
  };
}
