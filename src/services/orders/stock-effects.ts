import 'server-only';
import { randomUUID } from 'node:crypto';
import type { ClientSession } from 'mongodb';
import type { Collections } from '@/lib/db/collections';
import { AppError } from '@/lib/utils/errors';
import type { AuthContext } from '@/types/auth';
import type { OrderDoc, OrderLineItem } from '@/types/domain';
import type { TransitionRule } from './order-rules';

function makeId(prefix: string): string {
  return `${prefix}_${randomUUID().replaceAll('-', '').slice(0, 12)}`;
}

function sortLineItemsDeterministically(items: readonly OrderLineItem[]): OrderLineItem[] {
  return [...items].sort((a, b) => {
    const ka = `${a.productId}:${a.warehouseId}`;
    const kb = `${b.productId}:${b.warehouseId}`;
    return ka.localeCompare(kb);
  });
}

export async function applyStockEffect(
  cols: Collections,
  session: ClientSession,
  order: OrderDoc,
  rule: TransitionRule,
  ctx: AuthContext,
  now: Date
): Promise<void> {
  if (rule.stockEffect === 'NONE') return;

  // Process deterministically and sequentially on a single replica-set session to avoid
  // deadlocks across multi-item orders and ConflictingOperationInProgress on replica sets.
  const orderedItems = sortLineItemsDeterministically(order.lineItems);

  for (const item of orderedItems) {
    if (rule.stockEffect === 'RESERVE') {
      const updated = await cols.inventory.findOneAndUpdate(
        {
          tenantId: ctx.tenantId,
          productId: item.productId,
          warehouseId: item.warehouseId,
          $expr: {
            $gte: [{ $subtract: ['$onHand', '$reserved'] }, item.quantity],
          },
        },
        {
          $inc: { reserved: item.quantity },
          $set: { updatedAt: now },
        },
        { session, returnDocument: 'after' }
      );

      if (!updated) {
        const current = await cols.inventory.findOne(
          {
            tenantId: ctx.tenantId,
            productId: item.productId,
            warehouseId: item.warehouseId,
          },
          { session }
        );
        const onHand = current?.onHand ?? 0;
        const reserved = current?.reserved ?? 0;
        const available = onHand - reserved;
        throw new AppError(
          `Insufficient stock for ${item.sku} at ${item.warehouseCode}: requested ${item.quantity}, available ${available} (${onHand} on hand, ${reserved} reserved).`,
          409,
          'INSUFFICIENT_STOCK'
        );
      }

      await cols.stockMovements.insertOne(
        {
          _id: makeId('mov'),
          tenantId: ctx.tenantId,
          productId: item.productId,
          warehouseId: item.warehouseId,
          movementType: 'RESERVE',
          quantityDelta: 0,
          reservedDelta: item.quantity,
          onHandAfter: updated.onHand,
          reservedAfter: updated.reserved,
          reason: `Reserved for approved order ${order.orderNumber}`,
          orderId: order._id,
          orderNumber: order.orderNumber,
          performedBy: ctx.user.id,
          performedByName: ctx.user.name,
          createdAt: now,
        },
        { session }
      );
      continue;
    }

    if (rule.stockEffect === 'RELEASE') {
      const updated = await cols.inventory.findOneAndUpdate(
        {
          tenantId: ctx.tenantId,
          productId: item.productId,
          warehouseId: item.warehouseId,
          reserved: { $gte: item.quantity },
        },
        {
          $inc: { reserved: -item.quantity },
          $set: { updatedAt: now },
        },
        { session, returnDocument: 'after' }
      );

      if (!updated) {
        throw new AppError(
          `Cannot release ${item.quantity} reserved units for ${item.sku} at ${item.warehouseCode}: reservation mismatch.`,
          409,
          'RESERVATION_MISMATCH'
        );
      }

      await cols.stockMovements.insertOne(
        {
          _id: makeId('mov'),
          tenantId: ctx.tenantId,
          productId: item.productId,
          warehouseId: item.warehouseId,
          movementType: 'RELEASE',
          quantityDelta: 0,
          reservedDelta: -item.quantity,
          onHandAfter: updated.onHand,
          reservedAfter: updated.reserved,
          reason: `Released reservation from cancelled order ${order.orderNumber}`,
          orderId: order._id,
          orderNumber: order.orderNumber,
          performedBy: ctx.user.id,
          performedByName: ctx.user.name,
          createdAt: now,
        },
        { session }
      );
      continue;
    }

    // DISPATCH: atomically deduct onHand and release reserved together.
    const updated = await cols.inventory.findOneAndUpdate(
      {
        tenantId: ctx.tenantId,
        productId: item.productId,
        warehouseId: item.warehouseId,
        onHand: { $gte: item.quantity },
        reserved: { $gte: item.quantity },
      },
      {
        $inc: { onHand: -item.quantity, reserved: -item.quantity },
        $set: { updatedAt: now },
      },
      { session, returnDocument: 'after' }
    );

    if (!updated) {
      throw new AppError(
        `Cannot dispatch ${item.quantity} units of ${item.sku} from ${item.warehouseCode}: insufficient on-hand or reserved stock.`,
        409,
        'INSUFFICIENT_STOCK'
      );
    }

    await cols.stockMovements.insertOne(
      {
        _id: makeId('mov'),
        tenantId: ctx.tenantId,
        productId: item.productId,
        warehouseId: item.warehouseId,
        movementType: 'DISPATCH',
        quantityDelta: -item.quantity,
        reservedDelta: -item.quantity,
        onHandAfter: updated.onHand,
        reservedAfter: updated.reserved,
        reason: `Dispatched order ${order.orderNumber}`,
        orderId: order._id,
        orderNumber: order.orderNumber,
        performedBy: ctx.user.id,
        performedByName: ctx.user.name,
        createdAt: now,
      },
      { session }
    );
  }
}
