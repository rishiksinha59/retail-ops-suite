export interface NavItem {
  id: string;
  label: string;
  description: string;
  href: string;
  iconKey: 'dashboard' | 'inventory' | 'orders' | 'assistant' | 'brand';
  group: 'suite' | 'external';
  accent: string;
}

export const SUITE_NAV_ITEMS: readonly NavItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    description: 'Live KPIs & operations overview',
    href: '/dashboard',
    iconKey: 'dashboard',
    group: 'suite',
    accent: '#3b4fe4',
  },
  {
    id: 'inventory',
    label: 'Inventory',
    description: 'Products, warehouses & stock ledger',
    href: '/inventory',
    iconKey: 'inventory',
    group: 'suite',
    accent: '#0d9488',
  },
  {
    id: 'orders',
    label: 'Orders',
    description: 'Retail customers & order fulfillment',
    href: '/orders',
    iconKey: 'orders',
    group: 'suite',
    accent: '#d97706',
  },
  {
    id: 'assistant',
    label: 'AI Assistant',
    description: 'Data-grounded ops chat (OpenRouter)',
    href: '/assistant',
    iconKey: 'assistant',
    group: 'suite',
    accent: '#7c3aed',
  },
  {
    id: 'brand',
    label: 'Soraia Brand',
    description: 'Public D2C storefront showcase',
    href: '/brand',
    iconKey: 'brand',
    group: 'external',
    accent: '#9a3412',
  },
];
