import type { StockMovementType } from '@/types/domain';

export type StockHealth = 'healthy' | 'low' | 'out';

export interface WarehouseStockBreakdown {
  warehouseId: string;
  warehouseCode: string;
  warehouseName: string;
  city: string;
  onHand: number;
  reserved: number;
  available: number;
}

export interface ProductListItem {
  id: string;
  sku: string;
  name: string;
  description: string;
  category: string;
  unitPrice: number;
  reorderLevel: number;
  unit: string;
  isActive: boolean;
  totalOnHand: number;
  totalReserved: number;
  totalAvailable: number;
  stockHealth: StockHealth;
  warehouses: WarehouseStockBreakdown[];
  updatedAt: string;
}

export interface StockMovementItem {
  id: string;
  productId: string;
  sku: string;
  productName: string;
  warehouseId: string;
  warehouseCode: string;
  warehouseName: string;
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
  createdAt: string;
}

export interface ProductDetail extends ProductListItem {
  createdAt: string;
  recentMovements: StockMovementItem[];
}
