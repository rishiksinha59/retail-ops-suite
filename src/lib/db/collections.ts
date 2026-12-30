import type { Collection, Db } from 'mongodb';
import type {
  AiUsageLogDoc,
  CompanyDoc,
  CustomerDoc,
  IdempotencyKeyDoc,
  InventoryDoc,
  OrderDoc,
  OrderEventDoc,
  ProductDoc,
  StockMovementDoc,
  UserDoc,
  WarehouseDoc,
} from '@/types/domain';

export const COLLECTION_NAMES = {
  companies: 'companies',
  users: 'users',
  warehouses: 'warehouses',
  products: 'products',
  customers: 'customers',
  inventory: 'inventory',
  orders: 'orders',
  stockMovements: 'stockMovements',
  orderEvents: 'orderEvents',
  idempotencyKeys: 'idempotencyKeys',
  aiUsageLogs: 'aiUsageLogs',
} as const;

export interface Collections {
  companies: Collection<CompanyDoc>;
  users: Collection<UserDoc>;
  warehouses: Collection<WarehouseDoc>;
  products: Collection<ProductDoc>;
  customers: Collection<CustomerDoc>;
  inventory: Collection<InventoryDoc>;
  orders: Collection<OrderDoc>;
  stockMovements: Collection<StockMovementDoc>;
  orderEvents: Collection<OrderEventDoc>;
  idempotencyKeys: Collection<IdempotencyKeyDoc>;
  aiUsageLogs: Collection<AiUsageLogDoc>;
}

export function getCollections(db: Db): Collections {
  return {
    companies: db.collection<CompanyDoc>(COLLECTION_NAMES.companies),
    users: db.collection<UserDoc>(COLLECTION_NAMES.users),
    warehouses: db.collection<WarehouseDoc>(COLLECTION_NAMES.warehouses),
    products: db.collection<ProductDoc>(COLLECTION_NAMES.products),
    customers: db.collection<CustomerDoc>(COLLECTION_NAMES.customers),
    inventory: db.collection<InventoryDoc>(COLLECTION_NAMES.inventory),
    orders: db.collection<OrderDoc>(COLLECTION_NAMES.orders),
    stockMovements: db.collection<StockMovementDoc>(COLLECTION_NAMES.stockMovements),
    orderEvents: db.collection<OrderEventDoc>(COLLECTION_NAMES.orderEvents),
    idempotencyKeys: db.collection<IdempotencyKeyDoc>(COLLECTION_NAMES.idempotencyKeys),
    aiUsageLogs: db.collection<AiUsageLogDoc>(COLLECTION_NAMES.aiUsageLogs),
  };
}
