import 'server-only';
import { randomUUID } from 'node:crypto';
import { getDb, getMongoClient } from '@/lib/db/client';
import { getCollections } from '@/lib/db/collections';
import { requirePermission } from '@/lib/permissions/permissions';
import { AppError } from '@/lib/utils/errors';
import type { AuthContext } from '@/types/auth';
import type { StockAdjustmentInput } from '@/lib/validation/inventory';

function makeId(prefix: string): string {
  return `${prefix}_${randomUUID().replaceAll('-', '').slice(0, 12)}`;
}

export async function adjustStock(
  ctx: AuthContext,
  input: StockAdjustmentInput
): Promise<{
  productId: string;
  warehouseId: string;
  onHand: number;
  reserved: number;
  available: number;
  movementId: string;
}> {
  requirePermission(ctx, 'inventory:adjust');
  const client = await getMongoClient();
  const db = await getDb();
  const cols = getCollections(db);
  const now = new Date();
  const movementId = makeId('mov');

  let updatedOnHand = 0;
  let updatedReserved = 0;

  await client.withSession(async (session) => {
    await session.withTransaction(async () => {
      // Execute sequentially inside a MongoDB transaction session (parallel ops on one session trigger ConflictingOperationInProgress on replica sets).
      const product = await cols.products.findOne(
        { _id: input.productId, tenantId: ctx.tenantId },
        { projection: { _id: 1, sku: 1 }, session }
      );
      if (!product) {
        throw new AppError('Product not found.', 404, 'PRODUCT_NOT_FOUND');
      }

      const warehouse = await cols.warehouses.findOne(
        { _id: input.warehouseId, tenantId: ctx.tenantId },
        { projection: { _id: 1, code: 1 }, session }
      );
      if (!warehouse) {
        throw new AppError('Warehouse not found.', 404, 'WAREHOUSE_NOT_FOUND');
      }

      const filter =
        input.delta < 0
          ? {
              tenantId: ctx.tenantId,
              productId: input.productId,
              warehouseId: input.warehouseId,
              $expr: {
                $and: [
                  { $gte: [{ $add: ['$onHand', input.delta] }, 0] },
                  { $gte: [{ $add: ['$onHand', input.delta] }, '$reserved'] },
                ],
              },
            }
          : {
              tenantId: ctx.tenantId,
              productId: input.productId,
              warehouseId: input.warehouseId,
            };

      const invDoc = await cols.inventory.findOneAndUpdate(
        filter,
        {
          $inc: { onHand: input.delta },
          $set: { updatedAt: now },
        },
        { session, returnDocument: 'after' }
      );

      if (!invDoc) {
        const existing = await cols.inventory.findOne(
          {
            tenantId: ctx.tenantId,
            productId: input.productId,
            warehouseId: input.warehouseId,
          },
          { session }
        );

        if (!existing && input.delta > 0) {
          await cols.inventory.insertOne(
            {
              _id: makeId('inv'),
              tenantId: ctx.tenantId,
              productId: input.productId,
              warehouseId: input.warehouseId,
              onHand: input.delta,
              reserved: 0,
              updatedAt: now,
            },
            { session }
          );
          updatedOnHand = input.delta;
          updatedReserved = 0;
        } else if (!existing) {
          throw new AppError(
            'Cannot reduce stock below zero: no inventory record exists for this warehouse.',
            409,
            'INSUFFICIENT_STOCK'
          );
        } else {
          const available = existing.onHand - existing.reserved;
          throw new AppError(
            `Cannot reduce stock by ${Math.abs(input.delta)} units. Only ${available} unreserved units are available (${existing.onHand} on hand, ${existing.reserved} reserved).`,
            409,
            'INSUFFICIENT_STOCK'
          );
        }
      } else {
        updatedOnHand = invDoc.onHand;
        updatedReserved = invDoc.reserved;
      }

      await cols.stockMovements.insertOne(
        {
          _id: movementId,
          tenantId: ctx.tenantId,
          productId: input.productId,
          warehouseId: input.warehouseId,
          movementType: 'ADJUSTMENT',
          quantityDelta: input.delta,
          reservedDelta: 0,
          onHandAfter: updatedOnHand,
          reservedAfter: updatedReserved,
          reason: input.reason,
          performedBy: ctx.user.id,
          performedByName: ctx.user.name,
          createdAt: now,
        },
        { session }
      );
    });
  });

  return {
    productId: input.productId,
    warehouseId: input.warehouseId,
    onHand: updatedOnHand,
    reserved: updatedReserved,
    available: updatedOnHand - updatedReserved,
    movementId,
  };
}
