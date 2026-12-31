import 'server-only';
import type { Document } from 'mongodb';
import { getDb } from '@/lib/db/client';
import { getCollections } from '@/lib/db/collections';
import { assertTenantId } from '@/lib/dal/tenant';
import type { PaginatedResult } from '@/types/api';
import type { Role } from '@/types/domain';
import type { CustomerItem, OrderDetail, OrderListItem } from '@/types/orders';
import type { OrderQueryInput } from '@/lib/validation/orders';
import { WAREHOUSE_VISIBLE_STATUSES } from './order-rules';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function listCustomers(
  tenantId: string,
  search = ''
): Promise<CustomerItem[]> {
  const scopedTenantId = assertTenantId(tenantId);
  const db = await getDb();
  const cols = getCollections(db);

  const filter: Document = { tenantId: scopedTenantId };
  if (search.trim()) {
    const safe = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ name: safe }, { code: safe }, { city: safe }];
  }

  const docs = await cols.customers
    .find(filter, {
      projection: {
        _id: 1,
        code: 1,
        name: 1,
        contactName: 1,
        email: 1,
        phone: 1,
        city: 1,
        state: 1,
        gstin: 1,
        createdAt: 1,
      },
    })
    .sort({ name: 1 })
    .limit(200)
    .toArray();

  return docs.map((d) => ({
    id: d._id,
    code: d.code,
    name: d.name,
    contactName: d.contactName,
    email: d.email,
    phone: d.phone,
    city: d.city,
    state: d.state,
    gstin: d.gstin,
    createdAt: d.createdAt.toISOString(),
  }));
}

export async function listOrders(
  tenantId: string,
  role: Role,
  query: OrderQueryInput
): Promise<PaginatedResult<OrderListItem>> {
  const scopedTenantId = assertTenantId(tenantId);
  const db = await getDb();
  const cols = getCollections(db);

  const filter: Document = { tenantId: scopedTenantId };

  // Server-enforced visibility: Warehouse staff view fulfillment-ready & historical orders only.
  if (role === 'WAREHOUSE') {
    if (query.status !== 'all') {
      if (!WAREHOUSE_VISIBLE_STATUSES.includes(query.status)) {
        return {
          items: [],
          total: 0,
          page: query.page,
          pageSize: query.pageSize,
          totalPages: 1,
        };
      }
      filter.status = query.status;
    } else {
      filter.status = { $in: [...WAREHOUSE_VISIBLE_STATUSES] };
    }
  } else if (query.status !== 'all') {
    filter.status = query.status;
  }

  if (query.customerId) {
    filter.customerId = query.customerId;
  }
  if (query.minAmount !== undefined && query.minAmount > 0) {
    filter.totalAmount = { $gte: query.minAmount };
  }
  if (query.search) {
    const safe = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ orderNumber: safe }, { customerName: safe }];
  }

  const sortMap: Record<OrderQueryInput['sortBy'], string> = {
    createdAt: 'createdAt',
    totalAmount: 'totalAmount',
    orderNumber: 'orderNumber',
    status: 'status',
  };
  const sort: Document = {
    [sortMap[query.sortBy]]: query.sortDir === 'asc' ? 1 : -1,
    _id: -1,
  };

  const skip = (query.page - 1) * query.pageSize;
  const [docs, total] = await Promise.all([
    cols.orders
      .find(filter, {
        projection: {
          _id: 1,
          orderNumber: 1,
          customerId: 1,
          customerName: 1,
          'lineItems.quantity': 1,
          totalAmount: 1,
          status: 1,
          createdByName: 1,
          createdAt: 1,
          updatedAt: 1,
        },
      })
      .sort(sort)
      .skip(skip)
      .limit(query.pageSize)
      .toArray(),
    cols.orders.countDocuments(filter),
  ]);

  const items: OrderListItem[] = docs.map((d) => ({
    id: d._id,
    orderNumber: d.orderNumber,
    customerId: d.customerId,
    customerName: d.customerName,
    itemCount: d.lineItems.length,
    totalUnits: d.lineItems.reduce((sum, li) => sum + li.quantity, 0),
    totalAmount: d.totalAmount,
    status: d.status,
    createdByName: d.createdByName,
    createdAt: d.createdAt.toISOString(),
    updatedAt: d.updatedAt.toISOString(),
  }));

  return {
    items,
    total,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
  };
}

export async function getOrderDetail(
  tenantId: string,
  role: Role,
  orderId: string
): Promise<OrderDetail | null> {
  const scopedTenantId = assertTenantId(tenantId);
  const db = await getDb();
  const cols = getCollections(db);

  const order = await cols.orders.findOne({
    _id: orderId,
    tenantId: scopedTenantId,
  });
  if (!order) return null;

  if (
    role === 'WAREHOUSE' &&
    !WAREHOUSE_VISIBLE_STATUSES.includes(order.status)
  ) {
    return null;
  }

  const [events, movements] = await Promise.all([
    cols.orderEvents
      .find(
        { tenantId: scopedTenantId, orderId: order._id },
        {
          projection: {
            _id: 1,
            previousStatus: 1,
            newStatus: 1,
            performedBy: 1,
            performedByName: 1,
            notes: 1,
            createdAt: 1,
          },
        }
      )
      .sort({ createdAt: 1, _id: 1 })
      .toArray(),
    cols.stockMovements
      .find(
        { tenantId: scopedTenantId, orderId: order._id },
        {
          projection: {
            _id: 1,
            productId: 1,
            warehouseId: 1,
            movementType: 1,
            quantityDelta: 1,
            reservedDelta: 1,
            onHandAfter: 1,
            reservedAfter: 1,
            reason: 1,
            performedByName: 1,
            createdAt: 1,
          },
        }
      )
      .sort({ createdAt: 1, _id: 1 })
      .toArray(),
  ]);

  return {
    id: order._id,
    orderNumber: order.orderNumber,
    customerId: order.customerId,
    customerName: order.customerName,
    lineItems: order.lineItems,
    totalAmount: order.totalAmount,
    status: order.status,
    notes: order.notes,
    createdBy: order.createdBy,
    createdByName: order.createdByName,
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
    events: events.map((ev) => ({
      id: ev._id,
      previousStatus: ev.previousStatus,
      newStatus: ev.newStatus,
      performedBy: ev.performedBy,
      performedByName: ev.performedByName,
      notes: ev.notes,
      createdAt: ev.createdAt.toISOString(),
    })),
    stockMovements: movements.map((m) => ({
      id: m._id,
      productId: m.productId,
      warehouseId: m.warehouseId,
      movementType: m.movementType,
      quantityDelta: m.quantityDelta,
      reservedDelta: m.reservedDelta,
      onHandAfter: m.onHandAfter,
      reservedAfter: m.reservedAfter,
      reason: m.reason,
      performedByName: m.performedByName,
      createdAt: m.createdAt.toISOString(),
    })),
  };
}
