import type { OrderStatus } from '@/types/domain';

export interface StatusMetric {
  status: OrderStatus;
  count: number;
  totalValue: number;
}

export interface TopProductMetric {
  productId: string;
  sku: string;
  name: string;
  unitsSold: number;
  revenue: number;
}

export interface LowStockMetric {
  productId: string;
  sku: string;
  name: string;
  category: string;
  available: number;
  reserved: number;
  onHand: number;
  reorderLevel: number;
  deficit: number;
}

export interface WarehouseSummaryMetric {
  warehouseId: string;
  code: string;
  name: string;
  city: string;
  onHand: number;
  reserved: number;
  available: number;
  inventoryValue: number;
}

export interface TrendPoint {
  date: string;
  label: string;
  orderValue: number;
  orderCount: number;
}

export interface RecentOrderMetric {
  id: string;
  orderNumber: string;
  customerName: string;
  totalAmount: number;
  status: OrderStatus;
  createdAt: string;
}

export interface DashboardMetrics {
  kpis: {
    totalOrderValue: number;
    deliveredValue: number;
    totalOrders: number;
    pendingOrdersCount: number;
    pendingOrdersValue: number;
    pendingAbove50kCount: number;
    lowStockCount: number;
    outOfStockCount: number;
    totalAvailableUnits: number;
    totalReservedUnits: number;
  };
  ordersByStatus: StatusMetric[];
  topProducts: TopProductMetric[];
  lowStockWatchlist: LowStockMetric[];
  warehouseSummary: WarehouseSummaryMetric[];
  trend30d: TrendPoint[];
  recentOrders: RecentOrderMetric[];
}
