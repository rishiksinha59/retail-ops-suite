import type { OrderLineItem, OrderStatus, StockMovementType } from '@/types/domain';

export type OrderAction =
  | 'SUBMIT'
  | 'APPROVE'
  | 'REJECT'
  | 'PACK'
  | 'DISPATCH'
  | 'DELIVER'
  | 'CANCEL';

export interface CustomerItem {
  id: string;
  code: string;
  name: string;
  contactName: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  gstin?: string;
  createdAt: string;
}

export interface OrderListItem {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  itemCount: number;
  totalUnits: number;
  totalAmount: number;
  status: OrderStatus;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrderEventItem {
  id: string;
  previousStatus: OrderStatus | null;
  newStatus: OrderStatus;
  performedBy: string;
  performedByName: string;
  notes: string;
  createdAt: string;
}

export interface OrderStockMovementSummary {
  id: string;
  productId: string;
  warehouseId: string;
  movementType: StockMovementType;
  quantityDelta: number;
  reservedDelta: number;
  onHandAfter: number;
  reservedAfter: number;
  reason: string;
  performedByName: string;
  createdAt: string;
}

export interface OrderDetail {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  lineItems: OrderLineItem[];
  totalAmount: number;
  status: OrderStatus;
  notes: string;
  createdBy: string;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
  events: OrderEventItem[];
  stockMovements: OrderStockMovementSummary[];
}

export interface TransitionOrderResult {
  orderId: string;
  orderNumber: string;
  previousStatus: OrderStatus;
  newStatus: OrderStatus;
  replayed: boolean;
  message: string;
}
