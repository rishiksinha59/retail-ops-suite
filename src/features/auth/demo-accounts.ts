import type { Role } from '@/types/domain';

export interface DemoAccountOption {
  email: string;
  companyName: string;
  companySlug: 'meridian' | 'northstar';
  name: string;
  role: Role;
}

export const DEMO_ACCOUNTS: readonly DemoAccountOption[] = [
  {
    email: 'admin@meridian.demo',
    companyName: 'Meridian Retail Supply',
    companySlug: 'meridian',
    name: 'Aarav Mehta',
    role: 'ADMIN',
  },
  {
    email: 'sales@meridian.demo',
    companyName: 'Meridian Retail Supply',
    companySlug: 'meridian',
    name: 'Priya Nair',
    role: 'SALES',
  },
  {
    email: 'warehouse@meridian.demo',
    companyName: 'Meridian Retail Supply',
    companySlug: 'meridian',
    name: 'Rohan Kulkarni',
    role: 'WAREHOUSE',
  },
  {
    email: 'admin@northstar.demo',
    companyName: 'Northstar Wholesale Co.',
    companySlug: 'northstar',
    name: 'Ananya Verma',
    role: 'ADMIN',
  },
  {
    email: 'sales@northstar.demo',
    companyName: 'Northstar Wholesale Co.',
    companySlug: 'northstar',
    name: 'Kabir Malhotra',
    role: 'SALES',
  },
  {
    email: 'warehouse@northstar.demo',
    companyName: 'Northstar Wholesale Co.',
    companySlug: 'northstar',
    name: 'Devika Joshi',
    role: 'WAREHOUSE',
  },
];
