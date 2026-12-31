import 'server-only';
import { randomUUID } from 'node:crypto';
import { MongoServerError } from 'mongodb';
import { getDb, getMongoClient } from '@/lib/db/client';
import { getCollections } from '@/lib/db/collections';
import { requirePermission } from '@/lib/permissions/permissions';
import { AppError } from '@/lib/utils/errors';
import type { AuthContext } from '@/types/auth';
import type { OrderLineItem } from '@/types/domain';
import type { CustomerItem, OrderDetail } from '@/types/orders';
import type {
  CreateCustomerInput,
  CreateOrderInput,
} from '@/lib/validation/orders';
import { getOrderDetail } from './order-queries';

function makeId(prefix: string): string {
  return `${prefix}_${randomUUID().replaceAll('-', '').slice(0, 12)}`;
}

export async function createCustomer(
  ctx: AuthContext,
  input: CreateCustomerInput
): Promise<CustomerItem> {
  requirePermission(ctx, 'customer:write');
  const db = await getDb();
  const cols = getCollections(db);
  const now = new Date();
  const id = makeId('cus');
  const count = await cols.customers.countDocuments({ tenantId: ctx.tenantId });
  const prefix = ctx.user.tenantSlug.slice(0, 3).toUpperCase();
  const code = `${prefix}-RET-${String(count + 1).padStart(3, '0')}-${randomUUID().slice(0, 3).toUpperCase()}`;

  await cols.customers.insertOne({
    _id: id,
    tenantId: ctx.tenantId,
    code,
    name: input.name,
    contactName: input.contactName,
    email: input.email,
    phone: input.phone,
    city: input.city,
    state: input.state,
    ...(input.gstin ? { gstin: input.gstin } : {}),
    createdAt: now,
    updatedAt: now,
  });

  return {
    id,
    code,
    name: input.name,
    contactName: input.contactName,
    email: input.email,
    phone: input.phone,
    city: input.city,
    state: input.state,
    gstin: input.gstin || undefined,
    createdAt: now.toISOString(),
  };
}

export async function createOrder(
  ctx: AuthContext,
  input: CreateOrderInput
): Promise<OrderDetail> {
  requirePermission(ctx, 'order:create');
  if (input.submitImmediately) {
    requirePermission(ctx, 'order:submit');
  }

  const client = await getMongoClient();
  const db = await getDb();
  const cols = getCollections(db);

  // Merge duplicate (productId, warehouseId) rows so stock validation checks aggregate qty.
  const merged = new Map<string, { productId: string; warehouseId: string; quantity: number }>();
  for (const row of input.items) {
    const key = `${row.productId}:${row.warehouseId}`;
    const existing = merged.get(key);
    if (existing) existing.quantity += row.quantity;
    else merged.set(key, { ...row });
  }
  const normalizedItems = [...merged.values()];

  const idempotencyKey = input.idempotencyKey?.trim() || null;
  let orderId = '';

  try {
    await client.withSession(async (session) => {
      await session.withTransaction(async () => {
        if (idempotencyKey) {
          const existingKey = await cols.idempotencyKeys.findOne(
            { tenantId: ctx.tenantId, key: idempotencyKey },
            { session }
          );
          if (existingKey?.resourceId) {
            orderId = existingKey.resourceId;
            return;
          }
        }

        const customer = await cols.customers.findOne(
          { _id: input.customerId, tenantId: ctx.tenantId },
          { session }
        );
        if (!customer) {
          throw new AppError('Customer not found.', 404, 'CUSTOMER_NOT_FOUND');
        }

        // Batch product & warehouse lookups sequentially on the transaction session (2 reads instead of 2N).
        const productIds = [...new Set(normalizedItems.map((row) => row.productId))];
        const warehouseIds = [...new Set(normalizedItems.map((row) => row.warehouseId))];

        const products = await cols.products
          .find(
            { _id: { $in: productIds }, tenantId: ctx.tenantId, isActive: true },
            {
              projection: { _id: 1, sku: 1, name: 1, unitPrice: 1 },
              session,
            }
          )
          .toArray();
        const productMap = new Map(products.map((p) => [p._id, p]));

        const warehouses = await cols.warehouses
          .find(
            { _id: { $in: warehouseIds }, tenantId: ctx.tenantId, isActive: true },
            { projection: { _id: 1, code: 1 }, session }
          )
          .toArray();
        const warehouseMap = new Map(warehouses.map((w) => [w._id, w]));

        const lineItems: OrderLineItem[] = [];
        let totalAmount = 0;

        for (const row of normalizedItems) {
          const product = productMap.get(row.productId);
          if (!product) {
            throw new AppError(
              'One or more selected products were not found in your company catalog.',
              404,
              'PRODUCT_NOT_FOUND'
            );
          }

          const warehouse = warehouseMap.get(row.warehouseId);
          if (!warehouse) {
            throw new AppError(
              'One or more selected warehouses do not belong to your company.',
              404,
              'WAREHOUSE_NOT_FOUND'
            );
          }

          const lineTotal = Math.round(product.unitPrice * row.quantity * 100) / 100;
          totalAmount += lineTotal;
          lineItems.push({
            productId: product._id,
            sku: product.sku,
            productName: product.name,
            warehouseId: warehouse._id,
            warehouseCode: warehouse.code,
            quantity: row.quantity,
            unitPrice: product.unitPrice,
            lineTotal,
          });
        }

        const now = new Date();
        const newOrderId = makeId('ord');
        const prefix = ctx.user.tenantSlug.slice(0, 3).toUpperCase();
        const year = now.getUTCFullYear();
        const suffix = randomUUID().replaceAll('-', '').slice(0, 6).toUpperCase();
        const orderNumber = `ORD-${prefix}-${year}-${suffix}`;
        const initialStatus = input.submitImmediately ? 'SUBMITTED' : 'DRAFT';

        await cols.orders.insertOne(
          {
            _id: newOrderId,
            tenantId: ctx.tenantId,
            orderNumber,
            customerId: customer._id,
            customerName: customer.name,
            lineItems,
            totalAmount: Math.round(totalAmount * 100) / 100,
            status: initialStatus,
            notes: input.notes ?? '',
            createdBy: ctx.user.id,
            createdByName: ctx.user.name,
            createdAt: now,
            updatedAt: now,
          },
          { session }
        );

        await cols.orderEvents.insertOne(
          {
            _id: makeId('evt'),
            tenantId: ctx.tenantId,
            orderId: newOrderId,
            previousStatus: null,
            newStatus: 'DRAFT',
            performedBy: ctx.user.id,
            performedByName: ctx.user.name,
            notes: input.notes || 'Order created',
            createdAt: now,
          },
          { session }
        );

        if (input.submitImmediately) {
          await cols.orderEvents.insertOne(
            {
              _id: makeId('evt'),
              tenantId: ctx.tenantId,
              orderId: newOrderId,
              previousStatus: 'DRAFT',
              newStatus: 'SUBMITTED',
              performedBy: ctx.user.id,
              performedByName: ctx.user.name,
              notes: 'Submitted for admin approval on creation',
              createdAt: new Date(now.getTime() + 1),
            },
            { session }
          );
        }

        if (idempotencyKey) {
          await cols.idempotencyKeys.insertOne(
            {
              _id: makeId('idm'),
              tenantId: ctx.tenantId,
              key: idempotencyKey,
              action: 'ORDER_CREATE',
              resourceId: newOrderId,
              statusCode: 201,
              responseSnapshot: { orderId: newOrderId, orderNumber },
              createdAt: now,
              expiresAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
            },
            { session }
          );
        }

        orderId = newOrderId;
      });
    });
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000 && idempotencyKey) {
      const winner = await cols.idempotencyKeys.findOne({
        tenantId: ctx.tenantId,
        key: idempotencyKey,
      });
      if (winner?.resourceId) {
        orderId = winner.resourceId;
      } else {
        throw error;
      }
    } else {
      throw error;
    }
  }

  const detail = await getOrderDetail(ctx.tenantId, ctx.user.role, orderId);
  if (!detail) {
    throw new AppError('Failed to load created order.', 500, 'ORDER_LOAD_FAILED');
  }
  return detail;
}
