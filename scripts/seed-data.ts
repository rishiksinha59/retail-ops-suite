import type { Role } from '@/types/domain';

export const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD || 'Cadence@2026!';

export interface SeedCompany {
  _id: string;
  slug: string;
  name: string;
  currency: string;
  tagline: string;
}

export interface SeedWarehouse {
  _id: string;
  tenantId: string;
  code: string;
  name: string;
  city: string;
  state: string;
  isActive: boolean;
}

export interface SeedUser {
  _id: string;
  tenantId: string;
  email: string;
  name: string;
  role: Role;
  isActive: boolean;
}

export const SEED_COMPANIES: readonly SeedCompany[] = [
  {
    _id: 'cmp_meridian',
    slug: 'meridian',
    name: 'Meridian Retail Supply',
    currency: 'INR',
    tagline: 'Consumer electronics & smart home distribution across South & West India',
  },
  {
    _id: 'cmp_northstar',
    slug: 'northstar',
    name: 'Northstar Wholesale Co.',
    currency: 'INR',
    tagline: 'Homeware, kitchen & lifestyle wholesale supply for independent retailers',
  },
];

export const SEED_WAREHOUSES: readonly SeedWarehouse[] = [
  {
    _id: 'wh_mer_bom',
    tenantId: 'cmp_meridian',
    code: 'BOM-01',
    name: 'Mumbai Central Hub',
    city: 'Mumbai',
    state: 'Maharashtra',
    isActive: true,
  },
  {
    _id: 'wh_mer_blr',
    tenantId: 'cmp_meridian',
    code: 'BLR-01',
    name: 'Bengaluru South Depot',
    city: 'Bengaluru',
    state: 'Karnataka',
    isActive: true,
  },
  {
    _id: 'wh_nor_del',
    tenantId: 'cmp_northstar',
    code: 'DEL-01',
    name: 'Delhi NCR Hub',
    city: 'Gurugram',
    state: 'Haryana',
    isActive: true,
  },
  {
    _id: 'wh_nor_pnq',
    tenantId: 'cmp_northstar',
    code: 'PNQ-01',
    name: 'Pune West Depot',
    city: 'Pune',
    state: 'Maharashtra',
    isActive: true,
  },
];

export const SEED_USERS: readonly SeedUser[] = [
  {
    _id: 'usr_mer_admin',
    tenantId: 'cmp_meridian',
    email: 'admin@meridian.demo',
    name: 'Aarav Mehta',
    role: 'ADMIN',
    isActive: true,
  },
  {
    _id: 'usr_mer_sales',
    tenantId: 'cmp_meridian',
    email: 'sales@meridian.demo',
    name: 'Priya Nair',
    role: 'SALES',
    isActive: true,
  },
  {
    _id: 'usr_mer_warehouse',
    tenantId: 'cmp_meridian',
    email: 'warehouse@meridian.demo',
    name: 'Rohan Kulkarni',
    role: 'WAREHOUSE',
    isActive: true,
  },
  {
    _id: 'usr_nor_admin',
    tenantId: 'cmp_northstar',
    email: 'admin@northstar.demo',
    name: 'Ananya Verma',
    role: 'ADMIN',
    isActive: true,
  },
  {
    _id: 'usr_nor_sales',
    tenantId: 'cmp_northstar',
    email: 'sales@northstar.demo',
    name: 'Kabir Malhotra',
    role: 'SALES',
    isActive: true,
  },
  {
    _id: 'usr_nor_warehouse',
    tenantId: 'cmp_northstar',
    email: 'warehouse@northstar.demo',
    name: 'Devika Joshi',
    role: 'WAREHOUSE',
    isActive: true,
  },
];
