import 'server-only';
import { randomUUID } from 'node:crypto';
import { MongoServerError } from 'mongodb';
import { getDb, getMongoClient } from '@/lib/db/client';
import { getCollections } from '@/lib/db/collections';
import { requirePermission } from '@/lib/permissions/permissions';
import { AppError } from '@/lib/utils/errors';
import type { AuthContext } from '@/types/auth';
import type { OrderStatus } from '@/types/domain';
import type { TransitionOrderResult } from '@/types/orders';
import type { TransitionOrderInput } from '@/lib/validation/orders';
import { ORDER_TRANSITION_RULES } from './order-rules';
import { applyStockEffect } from './stock-effects';

function makeId(prefix: string): string {
  return `${prefix}_${randomUUID().replaceAll('-', '').slice(0, 12)}`;
}

function toResultFromSnapshot(
  snapshot: Record<string, unknown>
): TransitionOrderResult {
  return {
    orderId: String(snapshot.orderId ?? ''),
    orderNumber: String(snapshot.orderNumber ?? ''),
    previousStatus: String(snapshot.previousStatus ?? 'SUBMITTED') as OrderStatus,
    newStatus: String(snapshot.newStatus ?? 'APPROVED') as OrderStatus,
    replayed: true,
    message: `Duplicate request ignored safely (already ${String(snapshot.newStatus ?? '')}).`,
  };
}

export async function transitionOrder(
  ctx: AuthContext,
  orderId: string,
  input: TransitionOrderInput
): Promise<TransitionOrderResult> {
  const rule = ORDER_TRANSITION_RULES[input.action];
  requirePermission(ctx, rule.permission);

  const client = await getMongoClient();
  const db = await getDb();
  const cols = getCollections(db);
  const idempotencyKey = input.idempotencyKey.trim();

  let result: TransitionOrderResult | null = null;

  try {
    await client.withSession(async (session) => {
      await session.withTransaction(async () => {
        // Reset on every transaction retry attempt.
        result = null;

        const existingKey = await cols.idempotencyKeys.findOne(
          { tenantId: ctx.tenantId, key: idempotencyKey },
          { session }
        );
        if (existingKey) {
          if (existingKey.resourceId && existingKey.resourceId !== orderId) {
            throw new AppError(
              'Idempotency key was already used for a different resource.',
              409,
              'IDEMPOTENCY_CONFLICT'
            );
          }
          result = toResultFromSnapshot(existingKey.responseSnapshot);
          return;
        }

        const existingOrder = await cols.orders.findOne(
          { _id: orderId, tenantId: ctx.tenantId },
          { session }
        );
        if (!existingOrder) {
          throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
        }

        if (!rule.allowedFrom.includes(existingOrder.status)) {
          throw new AppError(
            `Cannot ${rule.action.toLowerCase()} order ${existingOrder.orderNumber} while in status ${existingOrder.status}. Allowed from: ${rule.allowedFrom.join(', ')}.`,
            409,
            'INVALID_ORDER_TRANSITION'
          );
        }

        const now = new Date();
        const updatedOrder = await cols.orders.findOneAndUpdate(
          {
            _id: orderId,
            tenantId: ctx.tenantId,
            status: existingOrder.status,
          },
          {
            $set: {
              status: rule.targetStatus,
              updatedAt: now,
            },
          },
          { session, returnDocument: 'after' }
        );

        if (!updatedOrder) {
          throw new AppError(
            `Order ${existingOrder.orderNumber} was modified concurrently. Please refresh and try again.`,
            409,
            'CONCURRENT_ORDER_UPDATE'
          );
        }

        await applyStockEffect(cols, session, updatedOrder, rule, ctx, now);

        await cols.orderEvents.insertOne(
          {
            _id: makeId('evt'),
            tenantId: ctx.tenantId,
            orderId: updatedOrder._id,
            previousStatus: existingOrder.status,
            newStatus: rule.targetStatus,
            performedBy: ctx.user.id,
            performedByName: ctx.user.name,
            notes: input.notes || `${rule.label} (${rule.action})`,
            createdAt: now,
          },
          { session }
        );

        const snapshot: Record<string, unknown> = {
          orderId: updatedOrder._id,
          orderNumber: updatedOrder.orderNumber,
          previousStatus: existingOrder.status,
          newStatus: rule.targetStatus,
        };

        await cols.idempotencyKeys.insertOne(
          {
            _id: makeId('idm'),
            tenantId: ctx.tenantId,
            key: idempotencyKey,
            action: `ORDER_${rule.action}`,
            resourceId: updatedOrder._id,
            statusCode: 200,
            responseSnapshot: snapshot,
            createdAt: now,
            expiresAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
          },
          { session }
        );

        result = {
          orderId: updatedOrder._id,
          orderNumber: updatedOrder.orderNumber,
          previousStatus: existingOrder.status,
          newStatus: rule.targetStatus,
          replayed: false,
          message: `Order ${updatedOrder.orderNumber} transitioned to ${rule.targetStatus}.`,
        };
      });
    });
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) {
      const winner = await cols.idempotencyKeys.findOne({
        tenantId: ctx.tenantId,
        key: idempotencyKey,
      });
      if (winner) {
        return toResultFromSnapshot(winner.responseSnapshot);
      }
    }
    throw error;
  }

  if (!result) {
    throw new AppError('Order transition failed.', 500, 'TRANSITION_FAILED');
  }
  return result;
}
