import type { Db } from 'mongodb';
import { COLLECTION_NAMES, getCollections } from './collections';

export async function ensureCollections(db: Db): Promise<void> {
  const existing = await db.listCollections({}, { nameOnly: true }).toArray();
  const existingNames = new Set(existing.map((c) => c.name));

  for (const name of Object.values(COLLECTION_NAMES)) {
    if (!existingNames.has(name)) {
      await db.createCollection(name);
    }
  }
}

export async function ensureIndexes(db: Db): Promise<void> {
  await ensureCollections(db);
  const cols = getCollections(db);

  await Promise.all([
    cols.companies.createIndex(
      { slug: 1 },
      { unique: true, name: 'uq_company_slug' }
    ),
    cols.users.createIndex(
      { email: 1 },
      { unique: true, name: 'uq_user_email' }
    ),
    cols.users.createIndex(
      { tenantId: 1, role: 1 },
      { name: 'idx_user_tenant_role' }
    ),
    cols.warehouses.createIndex(
      { tenantId: 1, code: 1 },
      { unique: true, name: 'uq_warehouse_tenant_code' }
    ),
    cols.products.createIndex(
      { tenantId: 1, sku: 1 },
      { unique: true, name: 'uq_product_tenant_sku' }
    ),
    cols.products.createIndex(
      { tenantId: 1, category: 1, name: 1 },
      { name: 'idx_product_tenant_category_name' }
    ),
    cols.products.createIndex(
      { tenantId: 1, name: 'text', sku: 'text' },
      { name: 'idx_product_text_search' }
    ),
    cols.customers.createIndex(
      { tenantId: 1, code: 1 },
      { unique: true, name: 'uq_customer_tenant_code' }
    ),
    cols.customers.createIndex(
      { tenantId: 1, name: 1 },
      { name: 'idx_customer_tenant_name' }
    ),
    cols.inventory.createIndex(
      { tenantId: 1, productId: 1, warehouseId: 1 },
      { unique: true, name: 'uq_inventory_tenant_product_warehouse' }
    ),
    cols.inventory.createIndex(
      { tenantId: 1, warehouseId: 1, productId: 1 },
      { name: 'idx_inventory_tenant_warehouse' }
    ),
    cols.orders.createIndex(
      { tenantId: 1, orderNumber: 1 },
      { unique: true, name: 'uq_order_tenant_number' }
    ),
    cols.orders.createIndex(
      { tenantId: 1, createdAt: -1 },
      { name: 'idx_order_tenant_created' }
    ),
    cols.orders.createIndex(
      { tenantId: 1, createdAt: -1, _id: -1 },
      { name: 'idx_order_tenant_created_id' }
    ),
    cols.orders.createIndex(
      { tenantId: 1, status: 1, createdAt: -1 },
      { name: 'idx_order_tenant_status_created' }
    ),
    cols.orders.createIndex(
      { tenantId: 1, customerId: 1, createdAt: -1 },
      { name: 'idx_order_tenant_customer_created' }
    ),
    cols.orders.createIndex(
      { tenantId: 1, status: 1, totalAmount: -1 },
      { name: 'idx_order_tenant_status_amount' }
    ),
    cols.stockMovements.createIndex(
      { tenantId: 1, productId: 1, createdAt: -1 },
      { name: 'idx_movement_tenant_product_created' }
    ),
    cols.stockMovements.createIndex(
      { tenantId: 1, orderId: 1 },
      { name: 'idx_movement_tenant_order' }
    ),
    cols.stockMovements.createIndex(
      { tenantId: 1, warehouseId: 1, createdAt: -1 },
      { name: 'idx_movement_tenant_warehouse_created' }
    ),
    cols.stockMovements.createIndex(
      { tenantId: 1, createdAt: -1 },
      { name: 'idx_movement_tenant_created' }
    ),
    cols.stockMovements.createIndex(
      { tenantId: 1, createdAt: -1, _id: -1 },
      { name: 'idx_movement_tenant_created_id' }
    ),
    cols.orderEvents.createIndex(
      { tenantId: 1, orderId: 1, createdAt: 1 },
      { name: 'idx_order_event_tenant_order_created' }
    ),
    cols.idempotencyKeys.createIndex(
      { tenantId: 1, key: 1 },
      { unique: true, name: 'uq_idempotency_tenant_key' }
    ),
    cols.idempotencyKeys.createIndex(
      { expiresAt: 1 },
      { expireAfterSeconds: 0, name: 'ttl_idempotency_expires' }
    ),
    cols.aiUsageLogs.createIndex(
      { tenantId: 1, createdAt: -1 },
      { name: 'idx_ai_usage_tenant_created' }
    ),
    cols.aiUsageLogs.createIndex(
      { tenantId: 1, userId: 1, createdAt: -1 },
      { name: 'idx_ai_usage_tenant_user_created' }
    ),
  ]);
}
