import type { Db } from 'mongodb';
import { getCollections } from '../src/lib/db/collections';
import type {
  CustomerDoc,
  OrderDoc,
  OrderEventDoc,
  OrderLineItem,
  OrderStatus,
  StockMovementDoc,
} from '../src/types/domain';
import { SEED_USERS, SEED_WAREHOUSES } from './seed-data';
import {
  MERIDIAN_STORES,
  NORTHSTAR_STORES,
  SEED_CITIES as CITIES,
} from './seed-order-fixtures';

export const CUSTOMERS_PER_COMPANY = 25;
export const ORDERS_PER_COMPANY = 1100;

function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

function pickStatus(i: number): OrderStatus {
  // Out of every 100 orders: 8 DRAFT, 14 SUBMITTED, 7 APPROVED, 5 PACKED, 14 DISPATCHED, 44 DELIVERED, 4 REJECTED, 4 CANCELLED
  const r = i % 100;
  if (r < 8) return 'DRAFT';
  if (r < 22) return 'SUBMITTED';
  if (r < 29) return 'APPROVED';
  if (r < 34) return 'PACKED';
  if (r < 48) return 'DISPATCHED';
  if (r < 92) return 'DELIVERED';
  if (r < 96) return 'REJECTED';
  return 'CANCELLED';
}

const STATUS_PATH: Record<OrderStatus, OrderStatus[]> = {
  DRAFT: ['DRAFT'],
  SUBMITTED: ['DRAFT', 'SUBMITTED'],
  APPROVED: ['DRAFT', 'SUBMITTED', 'APPROVED'],
  PACKED: ['DRAFT', 'SUBMITTED', 'APPROVED', 'PACKED'],
  DISPATCHED: ['DRAFT', 'SUBMITTED', 'APPROVED', 'PACKED', 'DISPATCHED'],
  DELIVERED: ['DRAFT', 'SUBMITTED', 'APPROVED', 'PACKED', 'DISPATCHED', 'DELIVERED'],
  REJECTED: ['DRAFT', 'SUBMITTED', 'REJECTED'],
  CANCELLED: ['DRAFT', 'SUBMITTED', 'APPROVED', 'CANCELLED'],
};

export async function seedOrders(db: Db): Promise<{
  customers: number;
  orders: number;
  events: number;
  reservedMovements: number;
}> {
  const cols = getCollections(db);
  const existingOrders = await cols.orders.countDocuments();
  if (existingOrders >= ORDERS_PER_COMPANY * 2) {
    return { customers: 0, orders: existingOrders, events: 0, reservedMovements: 0 };
  }

  const now = new Date();
  const configs = [
    { tenantId: 'cmp_meridian', tag: 'MER', stores: MERIDIAN_STORES, seed: 303 },
    { tenantId: 'cmp_northstar', tag: 'NOR', stores: NORTHSTAR_STORES, seed: 404 },
  ];

  let totalCustomers = 0;
  let totalOrders = 0;
  let totalEvents = 0;
  let totalReservedMovements = 0;

  for (const cfg of configs) {
    const existingForTenant = await cols.orders.countDocuments({ tenantId: cfg.tenantId });
    if (existingForTenant >= ORDERS_PER_COMPANY) {
      totalOrders += existingForTenant;
      continue;
    }

    const rand = seededRandom(cfg.seed);
    const warehouses = SEED_WAREHOUSES.filter((w) => w.tenantId === cfg.tenantId);
    const admin = SEED_USERS.find((u) => u.tenantId === cfg.tenantId && u.role === 'ADMIN')!;
    const sales = SEED_USERS.find((u) => u.tenantId === cfg.tenantId && u.role === 'SALES')!;
    const whUser = SEED_USERS.find((u) => u.tenantId === cfg.tenantId && u.role === 'WAREHOUSE')!;

    const products = await cols.products.find({ tenantId: cfg.tenantId }).toArray();
    const invRows = await cols.inventory.find({ tenantId: cfg.tenantId }).toArray();

    // Track live available stock per (productId, warehouseId) so ACTIVE reservations match DB 100%.
    const invState = new Map<string, { onHand: number; reserved: number; _id: string }>();
    for (const row of invRows) {
      invState.set(`${row.productId}:${row.warehouseId}`, {
        _id: row._id,
        onHand: row.onHand,
        reserved: row.reserved,
      });
    }

    const customerDocs: CustomerDoc[] = cfg.stores.map((name, idx) => {
      const [city, state] = CITIES[idx % CITIES.length]!;
      const createdAt = new Date(now.getTime() - (150 - idx) * 86_400_000);
      return {
        _id: `cus_${cfg.tag.toLowerCase()}_${String(idx + 1).padStart(3, '0')}`,
        tenantId: cfg.tenantId,
        code: `${cfg.tag}-RET-${String(idx + 1).padStart(3, '0')}`,
        name,
        contactName: `Manager ${idx + 1}`,
        email: `orders@${name.toLowerCase().replace(/[^a-z0-9]/g, '')}.demo`,
        phone: `+91 98${String(10000000 + idx * 123456).slice(0, 8)}`,
        city,
        state,
        createdAt,
        updatedAt: createdAt,
      };
    });

    const orderDocs: OrderDoc[] = [];
    const eventDocs: OrderEventDoc[] = [];
    const movDocs: StockMovementDoc[] = [];
    const reservedDeltas = new Map<string, number>();

    for (let i = 1; i <= ORDERS_PER_COMPANY; i++) {
      const customer = customerDocs[i % customerDocs.length]!;
      let status = pickStatus(i);
      const isActiveReservation = status === 'APPROVED' || status === 'PACKED';
      const itemCount = 1 + Math.floor(rand() * 3);
      const daysAgo = Math.floor(rand() * 90);
      const createdAt = new Date(now.getTime() - daysAgo * 86_400_000 - Math.floor(rand() * 43_200_000));
      const orderId = `ord_${cfg.tag.toLowerCase()}_${String(i).padStart(5, '0')}`;
      const orderNumber = `ORD-${cfg.tag}-2026-${String(i).padStart(5, '0')}`;

      const lineItems: OrderLineItem[] = [];
      const usedKeys = new Set<string>();

      for (let li = 0; li < itemCount; li++) {
        const product = products[Math.floor(rand() * products.length)]!;
        const wh = warehouses[(i + li) % warehouses.length]!;
        const key = `${product._id}:${wh._id}`;
        if (usedKeys.has(key)) continue;

        let qty = status === 'SUBMITTED' && i % 4 === 0 ? 8 + Math.floor(rand() * 14) : 2 + Math.floor(rand() * 7);
        const state = invState.get(key);

        if (isActiveReservation) {
          const avail = (state?.onHand ?? 0) - (state?.reserved ?? 0);
          if (!state || avail <= 0) continue;
          qty = Math.min(qty, avail, 4);
        }

        usedKeys.add(key);
        const lineTotal = Math.round(product.unitPrice * qty * 100) / 100;
        lineItems.push({
          productId: product._id,
          sku: product.sku,
          productName: product.name,
          warehouseId: wh._id,
          warehouseCode: wh.code,
          quantity: qty,
          unitPrice: product.unitPrice,
          lineTotal,
        });

        if (isActiveReservation && state) {
          state.reserved += qty;
          reservedDeltas.set(state._id, (reservedDeltas.get(state._id) ?? 0) + qty);
          movDocs.push({
            _id: `mov_res_${orderId}_${li}`,
            tenantId: cfg.tenantId,
            productId: product._id,
            warehouseId: wh._id,
            movementType: 'RESERVE',
            quantityDelta: 0,
            reservedDelta: qty,
            onHandAfter: state.onHand,
            reservedAfter: state.reserved,
            reason: `Reserved for approved order ${orderNumber}`,
            orderId,
            orderNumber,
            performedBy: admin._id,
            performedByName: admin.name,
            createdAt: new Date(createdAt.getTime() + 2 * 3_600_000),
          });
        }
      }

      if (lineItems.length === 0) {
        const fallbackProd = products[i % products.length]!;
        const fallbackWh = warehouses[0]!;
        status = 'SUBMITTED';
        lineItems.push({
          productId: fallbackProd._id,
          sku: fallbackProd.sku,
          productName: fallbackProd.name,
          warehouseId: fallbackWh._id,
          warehouseCode: fallbackWh.code,
          quantity: 3,
          unitPrice: fallbackProd.unitPrice,
          lineTotal: fallbackProd.unitPrice * 3,
        });
      }

      const totalAmount = Math.round(lineItems.reduce((s, x) => s + x.lineTotal, 0) * 100) / 100;
      const steps = STATUS_PATH[status];
      const lastTimestamp = new Date(createdAt.getTime() + (steps.length - 1) * 3_600_000);

      orderDocs.push({
        _id: orderId,
        tenantId: cfg.tenantId,
        orderNumber,
        customerId: customer._id,
        customerName: customer.name,
        lineItems,
        totalAmount,
        status,
        notes: status === 'SUBMITTED' ? 'Awaiting admin stock approval' : 'Seeded wholesale supply order',
        createdBy: sales._id,
        createdByName: sales.name,
        createdAt,
        updatedAt: lastTimestamp,
      });

      steps.forEach((step, idx) => {
        const actor =
          step === 'DRAFT' || step === 'SUBMITTED'
            ? sales
            : step === 'APPROVED' || step === 'REJECTED' || step === 'CANCELLED'
              ? admin
              : whUser;
        eventDocs.push({
          _id: `evt_${orderId}_${idx}`,
          tenantId: cfg.tenantId,
          orderId,
          previousStatus: idx === 0 ? null : steps[idx - 1]!,
          newStatus: step,
          performedBy: actor._id,
          performedByName: actor.name,
          notes: `Transitioned to ${step}`,
          createdAt: new Date(createdAt.getTime() + idx * 3_600_000),
        });
      });
    }

    await cols.customers.bulkWrite(
      customerDocs.map((doc) => ({ updateOne: { filter: { _id: doc._id }, update: { $setOnInsert: doc }, upsert: true } })),
      { ordered: false }
    );
    await cols.orders.bulkWrite(
      orderDocs.map((doc) => ({ updateOne: { filter: { _id: doc._id }, update: { $setOnInsert: doc }, upsert: true } })),
      { ordered: false }
    );
    await cols.orderEvents.bulkWrite(
      eventDocs.map((doc) => ({ updateOne: { filter: { _id: doc._id }, update: { $setOnInsert: doc }, upsert: true } })),
      { ordered: false }
    );
    if (movDocs.length > 0) {
      await cols.stockMovements.bulkWrite(
        movDocs.map((doc) => ({ updateOne: { filter: { _id: doc._id }, update: { $setOnInsert: doc }, upsert: true } })),
        { ordered: false }
      );
    }
    if (reservedDeltas.size > 0) {
      await cols.inventory.bulkWrite(
        [...reservedDeltas.entries()].map(([invId, incVal]) => ({
          updateOne: {
            filter: { _id: invId },
            update: { $inc: { reserved: incVal }, $set: { updatedAt: now } },
          },
        })),
        { ordered: false }
      );
    }

    totalCustomers += customerDocs.length;
    totalOrders += orderDocs.length;
    totalEvents += eventDocs.length;
    totalReservedMovements += movDocs.length;
  }

  return {
    customers: totalCustomers,
    orders: totalOrders,
    events: totalEvents,
    reservedMovements: totalReservedMovements,
  };
}
