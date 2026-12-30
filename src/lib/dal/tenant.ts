import 'server-only';
import { getDb } from '@/lib/db/client';
import { getCollections } from '@/lib/db/collections';
import { AppError } from '@/lib/utils/errors';

export function assertTenantId(tenantId: string): string {
  const normalized = tenantId.trim();
  if (!normalized) {
    throw new AppError('Missing tenant scope.', 403, 'TENANT_SCOPE_REQUIRED');
  }
  return normalized;
}

export interface SafeWarehouse {
  id: string;
  tenantId: string;
  code: string;
  name: string;
  city: string;
  state: string;
  isActive: boolean;
}

export interface TenantOverview {
  company: {
    id: string;
    name: string;
    slug: string;
    currency: string;
    tagline: string;
  };
  warehouses: SafeWarehouse[];
  counts: {
    warehouses: number;
    products: number;
    customers: number;
    orders: number;
    teamMembers: number;
  };
}

export async function listTenantWarehouses(
  tenantId: string
): Promise<SafeWarehouse[]> {
  const scopedTenantId = assertTenantId(tenantId);
  const db = await getDb();
  const cols = getCollections(db);

  const docs = await cols.warehouses
    .find(
      { tenantId: scopedTenantId },
      {
        projection: {
          _id: 1,
          tenantId: 1,
          code: 1,
          name: 1,
          city: 1,
          state: 1,
          isActive: 1,
        },
      }
    )
    .sort({ code: 1 })
    .toArray();

  return docs.map((doc) => ({
    id: doc._id,
    tenantId: doc.tenantId,
    code: doc.code,
    name: doc.name,
    city: doc.city,
    state: doc.state,
    isActive: doc.isActive,
  }));
}

export async function getTenantWarehouseById(
  tenantId: string,
  warehouseId: string
): Promise<SafeWarehouse | null> {
  const scopedTenantId = assertTenantId(tenantId);
  const db = await getDb();
  const cols = getCollections(db);

  const doc = await cols.warehouses.findOne(
    { _id: warehouseId, tenantId: scopedTenantId },
    {
      projection: {
        _id: 1,
        tenantId: 1,
        code: 1,
        name: 1,
        city: 1,
        state: 1,
        isActive: 1,
      },
    }
  );

  if (!doc) return null;

  return {
    id: doc._id,
    tenantId: doc.tenantId,
    code: doc.code,
    name: doc.name,
    city: doc.city,
    state: doc.state,
    isActive: doc.isActive,
  };
}

export async function getTenantOverview(
  tenantId: string
): Promise<TenantOverview> {
  const scopedTenantId = assertTenantId(tenantId);
  const db = await getDb();
  const cols = getCollections(db);

  const [company, warehouses, products, customers, orders, teamMembers] =
    await Promise.all([
      cols.companies.findOne(
        { _id: scopedTenantId },
        { projection: { _id: 1, name: 1, slug: 1, currency: 1, tagline: 1 } }
      ),
      listTenantWarehouses(scopedTenantId),
      cols.products.countDocuments({ tenantId: scopedTenantId }),
      cols.customers.countDocuments({ tenantId: scopedTenantId }),
      cols.orders.countDocuments({ tenantId: scopedTenantId }),
      cols.users.countDocuments({ tenantId: scopedTenantId, isActive: true }),
    ]);

  if (!company) {
    throw new AppError('Tenant company not found.', 404, 'TENANT_NOT_FOUND');
  }

  return {
    company: {
      id: company._id,
      name: company.name,
      slug: company.slug,
      currency: company.currency,
      tagline: company.tagline,
    },
    warehouses,
    counts: {
      warehouses: warehouses.length,
      products,
      customers,
      orders,
      teamMembers,
    },
  };
}
