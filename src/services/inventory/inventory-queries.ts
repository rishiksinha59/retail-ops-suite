import 'server-only';
import type { Document } from 'mongodb';
import { getDb } from '@/lib/db/client';
import { getCollections } from '@/lib/db/collections';
import { assertTenantId, listTenantWarehouses } from '@/lib/dal/tenant';
import type { PaginatedResult } from '@/types/api';
import type {
  ProductDetail,
  ProductListItem,
  StockHealth,
  WarehouseStockBreakdown,
} from '@/types/inventory';
import type { InventoryQueryInput } from '@/lib/validation/inventory';
import { listStockMovements } from './movement-queries';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function computeStockHealth(
  available: number,
  reorderLevel: number
): StockHealth {
  if (available <= 0) return 'out';
  if (available <= reorderLevel) return 'low';
  return 'healthy';
}

interface AggProductRow {
  _id: string;
  sku: string;
  name: string;
  description: string;
  category: string;
  unitPrice: number;
  reorderLevel: number;
  unit: string;
  isActive: boolean;
  updatedAt: Date;
  totalOnHand: number;
  totalReserved: number;
  totalAvailable: number;
  inventoryRows: Array<{
    warehouseId: string;
    onHand: number;
    reserved: number;
  }>;
}

export async function listProducts(
  tenantId: string,
  query: InventoryQueryInput
): Promise<PaginatedResult<ProductListItem>> {
  const scopedTenantId = assertTenantId(tenantId);
  const db = await getDb();
  const cols = getCollections(db);
  const warehouses = await listTenantWarehouses(scopedTenantId);
  const warehouseMap = new Map(warehouses.map((w) => [w.id, w]));

  const matchProduct: Document = { tenantId: scopedTenantId };
  if (query.category && query.category !== 'all') {
    matchProduct.category = query.category;
  }
  if (query.search) {
    const safe = new RegExp(escapeRegex(query.search), 'i');
    matchProduct.$or = [{ sku: safe }, { name: safe }, { category: safe }];
  }

  const invMatch: Document = { tenantId: scopedTenantId };
  if (query.warehouseId && query.warehouseId !== 'all') {
    invMatch.warehouseId = query.warehouseId;
  }

  const postMatch: Document = {};
  if (query.stockStatus === 'out') {
    postMatch.totalAvailable = { $lte: 0 };
  } else if (query.stockStatus === 'low') {
    postMatch.$expr = {
      $and: [
        { $gt: ['$totalAvailable', 0] },
        { $lte: ['$totalAvailable', '$reorderLevel'] },
      ],
    };
  } else if (query.stockStatus === 'attention') {
    postMatch.$expr = { $lte: ['$totalAvailable', '$reorderLevel'] };
  } else if (query.stockStatus === 'healthy') {
    postMatch.$expr = { $gt: ['$totalAvailable', '$reorderLevel'] };
  }

  const sortFieldMap: Record<InventoryQueryInput['sortBy'], string> = {
    name: 'name',
    sku: 'sku',
    unitPrice: 'unitPrice',
    available: 'totalAvailable',
    updatedAt: 'updatedAt',
  };
  const sortStage: Document = {
    [sortFieldMap[query.sortBy]]: query.sortDir === 'desc' ? -1 : 1,
    _id: 1,
  };

  const skip = (query.page - 1) * query.pageSize;
  const pipeline: Document[] = [
    { $match: matchProduct },
    {
      $lookup: {
        from: 'inventory',
        let: { prodId: '$_id' },
        pipeline: [
          {
            $match: {
              ...invMatch,
              $expr: { $eq: ['$productId', '$$prodId'] },
            },
          },
          { $project: { _id: 0, warehouseId: 1, onHand: 1, reserved: 1 } },
        ],
        as: 'inventoryRows',
      },
    },
    {
      $addFields: {
        totalOnHand: { $sum: '$inventoryRows.onHand' },
        totalReserved: { $sum: '$inventoryRows.reserved' },
      },
    },
    {
      $addFields: {
        totalAvailable: { $subtract: ['$totalOnHand', '$totalReserved'] },
      },
    },
  ];

  if (Object.keys(postMatch).length > 0) {
    pipeline.push({ $match: postMatch });
  }

  pipeline.push({
    $facet: {
      items: [{ $sort: sortStage }, { $skip: skip }, { $limit: query.pageSize }],
      totalCount: [{ $count: 'count' }],
    },
  });

  const [result] = await cols.products
    .aggregate<{ items: AggProductRow[]; totalCount: Array<{ count: number }> }>(pipeline)
    .toArray();

  const rawItems = result?.items ?? [];
  const total = result?.totalCount[0]?.count ?? 0;

  const visibleWarehouses =
    query.warehouseId && query.warehouseId !== 'all'
      ? warehouses.filter((w) => w.id === query.warehouseId)
      : warehouses;

  const items: ProductListItem[] = rawItems.map((row) => {
    const byWh = new Map(row.inventoryRows.map((r) => [r.warehouseId, r]));
    const breakdown: WarehouseStockBreakdown[] = visibleWarehouses.map((w) => {
      const inv = byWh.get(w.id);
      const onHand = inv?.onHand ?? 0;
      const reserved = inv?.reserved ?? 0;
      return {
        warehouseId: w.id,
        warehouseCode: warehouseMap.get(w.id)?.code ?? w.code,
        warehouseName: w.name,
        city: w.city,
        onHand,
        reserved,
        available: onHand - reserved,
      };
    });

    return {
      id: row._id,
      sku: row.sku,
      name: row.name,
      description: row.description,
      category: row.category,
      unitPrice: row.unitPrice,
      reorderLevel: row.reorderLevel,
      unit: row.unit,
      isActive: row.isActive,
      totalOnHand: row.totalOnHand,
      totalReserved: row.totalReserved,
      totalAvailable: row.totalAvailable,
      stockHealth: computeStockHealth(row.totalAvailable, row.reorderLevel),
      warehouses: breakdown,
      updatedAt: row.updatedAt.toISOString(),
    };
  });

  return {
    items,
    total,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
  };
}

export async function listProductCategories(tenantId: string): Promise<string[]> {
  const scopedTenantId = assertTenantId(tenantId);
  const db = await getDb();
  const cols = getCollections(db);
  const categories = await cols.products.distinct('category', {
    tenantId: scopedTenantId,
  });
  return categories.filter((c): c is string => typeof c === 'string').sort();
}

export async function getProductDetail(
  tenantId: string,
  productId: string
): Promise<ProductDetail | null> {
  const scopedTenantId = assertTenantId(tenantId);
  const db = await getDb();
  const cols = getCollections(db);

  const product = await cols.products.findOne({
    _id: productId,
    tenantId: scopedTenantId,
  });
  if (!product) return null;

  const [warehouses, invRows, movements] = await Promise.all([
    listTenantWarehouses(scopedTenantId),
    cols.inventory
      .find({ tenantId: scopedTenantId, productId: product._id })
      .toArray(),
    listStockMovements(scopedTenantId, {
      productId: product._id,
      warehouseId: '',
      movementType: 'all',
      page: 1,
      pageSize: 25,
    }),
  ]);

  const invMap = new Map(invRows.map((r) => [r.warehouseId, r]));
  let totalOnHand = 0;
  let totalReserved = 0;

  const breakdown: WarehouseStockBreakdown[] = warehouses.map((w) => {
    const inv = invMap.get(w.id);
    const onHand = inv?.onHand ?? 0;
    const reserved = inv?.reserved ?? 0;
    totalOnHand += onHand;
    totalReserved += reserved;
    return {
      warehouseId: w.id,
      warehouseCode: w.code,
      warehouseName: w.name,
      city: w.city,
      onHand,
      reserved,
      available: onHand - reserved,
    };
  });

  const totalAvailable = totalOnHand - totalReserved;
  return {
    id: product._id,
    sku: product.sku,
    name: product.name,
    description: product.description,
    category: product.category,
    unitPrice: product.unitPrice,
    reorderLevel: product.reorderLevel,
    unit: product.unit,
    isActive: product.isActive,
    totalOnHand,
    totalReserved,
    totalAvailable,
    stockHealth: computeStockHealth(totalAvailable, product.reorderLevel),
    warehouses: breakdown,
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
    recentMovements: movements.items,
  };
}
