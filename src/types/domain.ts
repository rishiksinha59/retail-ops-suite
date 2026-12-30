export type Role = 'ADMIN' | 'SALES' | 'WAREHOUSE';

export type Permission =
  | 'dashboard:read'
  | 'inventory:read'
  | 'inventory:write'
  | 'inventory:adjust'
  | 'customer:read'
  | 'customer:write'
  | 'order:read'
  | 'order:create'
  | 'order:submit'
  | 'order:approve'
  | 'order:reject'
  | 'order:cancel'
  | 'order:pack'
  | 'order:dispatch'
  | 'order:deliver'
  | 'assistant:query'
  | 'ai:usage:read';

export type OrderStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'APPROVED'
  | 'PACKED'
  | 'DISPATCHED'
  | 'DELIVERED'
  | 'REJECTED'
  | 'CANCELLED';

export type StockMovementType =
  | 'INITIAL'
  | 'ADJUSTMENT'
  | 'RESERVE'
  | 'RELEASE'
  | 'DISPATCH';

export interface CompanyDoc {
  _id: string;
  slug: string;
  name: string;
  currency: string;
  tagline: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserDoc {
  _id: string;
  tenantId: string;
  email: string;
  name: string;
  role: Role;
  passwordHash: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface WarehouseDoc {
  _id: string;
  tenantId: string;
  code: string;
  name: string;
  city: string;
  state: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProductDoc {
  _id: string;
  tenantId: string;
  sku: string;
  name: string;
  description: string;
  category: string;
  unitPrice: number;
  reorderLevel: number;
  unit: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CustomerDoc {
  _id: string;
  tenantId: string;
  code: string;
  name: string;
  contactName: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  gstin?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface InventoryDoc {
  _id: string;
  tenantId: string;
  productId: string;
  warehouseId: string;
  onHand: number;
  reserved: number;
  updatedAt: Date;
}

export interface OrderLineItem {
  productId: string;
  sku: string;
  productName: string;
  warehouseId: string;
  warehouseCode: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface OrderDoc {
  _id: string;
  tenantId: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  lineItems: OrderLineItem[];
  totalAmount: number;
  status: OrderStatus;
  notes: string;
  createdBy: string;
  createdByName: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface StockMovementDoc {
  _id: string;
  tenantId: string;
  productId: string;
  warehouseId: string;
  movementType: StockMovementType;
  quantityDelta: number;
  reservedDelta: number;
  onHandAfter: number;
  reservedAfter: number;
  reason: string;
  orderId?: string;
  orderNumber?: string;
  performedBy: string;
  performedByName: string;
  createdAt: Date;
}

export interface OrderEventDoc {
  _id: string;
  tenantId: string;
  orderId: string;
  previousStatus: OrderStatus | null;
  newStatus: OrderStatus;
  performedBy: string;
  performedByName: string;
  notes: string;
  createdAt: Date;
}

export interface IdempotencyKeyDoc {
  _id: string;
  tenantId: string;
  key: string;
  action: string;
  resourceId?: string;
  statusCode: number;
  responseSnapshot: Record<string, unknown>;
  createdAt: Date;
  expiresAt: Date;
}

export interface AiUsageLogDoc {
  _id: string;
  tenantId: string;
  userId: string;
  requestId: string;
  mode: 'openrouter' | 'fallback';
  selectedModel: string;
  intent: string;
  promptTokens: number | null;
  completionTokens: number | null;
  totalTokens: number | null;
  status: 'SUCCESS' | 'FALLBACK' | 'RATE_LIMITED' | 'ERROR';
  durationMs: number;
  errorMessage?: string;
  createdAt: Date;
}
