import 'server-only';
import { randomUUID } from 'node:crypto';
import { MongoServerError } from 'mongodb';
import { getDb, getMongoClient } from '@/lib/db/client';
import { getCollections } from '@/lib/db/collections';
import { listTenantWarehouses } from '@/lib/dal/tenant';
import { requirePermission } from '@/lib/permissions/permissions';
import { AppError } from '@/lib/utils/errors';
import type { AuthContext } from '@/types/auth';
import type {
  CreateProductInput,
  UpdateProductInput,
} from '@/lib/validation/inventory';
import { getProductDetail } from './inventory-queries';
import type { ProductDetail } from '@/types/inventory';

function makeId(prefix: string): string {
  return `${prefix}_${randomUUID().replaceAll('-', '').slice(0, 12)}`;
}

export async function createProduct(
  ctx: AuthContext,
  input: CreateProductInput
): Promise<ProductDetail> {
  requirePermission(ctx, 'inventory:write');
  const client = await getMongoClient();
  const db = await getDb();
  const cols = getCollections(db);
  const warehouses = await listTenantWarehouses(ctx.tenantId);

  if (warehouses.length === 0) {
    throw new AppError(
      'No warehouses configured for this company.',
      400,
      'NO_WAREHOUSES'
    );
  }

  const targetWarehouseId = input.initialWarehouseId
    ? warehouses.find((w) => w.id === input.initialWarehouseId)?.id
    : warehouses[0]?.id;

  if (input.initialWarehouseId && !targetWarehouseId) {
    throw new AppError(
      'Selected warehouse does not belong to your company.',
      404,
      'WAREHOUSE_NOT_FOUND'
    );
  }

  const productId = makeId('prd');
  const now = new Date();

  try {
    await client.withSession(async (session) => {
      await session.withTransaction(async () => {
        await cols.products.insertOne(
          {
            _id: productId,
            tenantId: ctx.tenantId,
            sku: input.sku,
            name: input.name,
            description: input.description ?? '',
            category: input.category,
            unitPrice: input.unitPrice,
            reorderLevel: input.reorderLevel,
            unit: input.unit ?? 'pcs',
            isActive: true,
            createdAt: now,
            updatedAt: now,
          },
          { session }
        );

        const inventoryDocs = warehouses.map((w) => {
          const initial =
            w.id === targetWarehouseId ? input.initialStock ?? 0 : 0;
          return {
            _id: makeId('inv'),
            tenantId: ctx.tenantId,
            productId,
            warehouseId: w.id,
            onHand: initial,
            reserved: 0,
            updatedAt: now,
          };
        });

        await cols.inventory.insertMany(inventoryDocs, { session });

        if ((input.initialStock ?? 0) > 0 && targetWarehouseId) {
          await cols.stockMovements.insertOne(
            {
              _id: makeId('mov'),
              tenantId: ctx.tenantId,
              productId,
              warehouseId: targetWarehouseId,
              movementType: 'INITIAL',
              quantityDelta: input.initialStock ?? 0,
              reservedDelta: 0,
              onHandAfter: input.initialStock ?? 0,
              reservedAfter: 0,
              reason: 'Initial opening stock on product creation',
              performedBy: ctx.user.id,
              performedByName: ctx.user.name,
              createdAt: now,
            },
            { session }
          );
        }
      });
    });
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) {
      throw new AppError(
        `SKU "${input.sku}" already exists in your company catalog.`,
        409,
        'DUPLICATE_SKU'
      );
    }
    throw error;
  }

  const created = await getProductDetail(ctx.tenantId, productId);
  if (!created) {
    throw new AppError(
      'Failed to load newly created product.',
      500,
      'PRODUCT_LOAD_FAILED'
    );
  }
  return created;
}

export async function updateProduct(
  ctx: AuthContext,
  productId: string,
  input: UpdateProductInput
): Promise<ProductDetail> {
  requirePermission(ctx, 'inventory:write');
  const db = await getDb();
  const cols = getCollections(db);

  const updates: Record<string, unknown> = { updatedAt: new Date() };
  if (input.name !== undefined) updates.name = input.name;
  if (input.description !== undefined) updates.description = input.description;
  if (input.category !== undefined) updates.category = input.category;
  if (input.unitPrice !== undefined) updates.unitPrice = input.unitPrice;
  if (input.reorderLevel !== undefined) updates.reorderLevel = input.reorderLevel;
  if (input.unit !== undefined) updates.unit = input.unit;
  if (input.isActive !== undefined) updates.isActive = input.isActive;

  const result = await cols.products.findOneAndUpdate(
    { _id: productId, tenantId: ctx.tenantId },
    { $set: updates },
    { returnDocument: 'after' }
  );

  if (!result) {
    throw new AppError('Product not found.', 404, 'PRODUCT_NOT_FOUND');
  }

  const detail = await getProductDetail(ctx.tenantId, productId);
  if (!detail) {
    throw new AppError('Product not found.', 404, 'PRODUCT_NOT_FOUND');
  }
  return detail;
}

export { adjustStock } from './stock-adjustments';
