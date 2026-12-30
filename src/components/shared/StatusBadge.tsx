import { Badge } from '@/components/ui/badge';
import type { OrderStatus, Role } from '@/types/domain';

type BadgeVariant = 'default' | 'neutral' | 'success' | 'warning' | 'danger' | 'info';

const ROLE_STYLES: Record<Role, { label: string; variant: BadgeVariant }> = {
  ADMIN: { label: 'Admin', variant: 'default' },
  SALES: { label: 'Sales', variant: 'info' },
  WAREHOUSE: { label: 'Warehouse', variant: 'warning' },
};

const ORDER_STATUS_STYLES: Record<OrderStatus, { label: string; variant: BadgeVariant }> = {
  DRAFT: { label: 'Draft', variant: 'neutral' },
  SUBMITTED: { label: 'Submitted', variant: 'warning' },
  APPROVED: { label: 'Approved', variant: 'info' },
  PACKED: { label: 'Packed', variant: 'default' },
  DISPATCHED: { label: 'Dispatched', variant: 'default' },
  DELIVERED: { label: 'Delivered', variant: 'success' },
  REJECTED: { label: 'Rejected', variant: 'danger' },
  CANCELLED: { label: 'Cancelled', variant: 'danger' },
};

export function RoleBadge({ role }: { role: Role }) {
  const cfg = ROLE_STYLES[role];
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const cfg = ORDER_STATUS_STYLES[status];
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function StatusBadge({
  label,
  variant = 'neutral',
}: {
  label: string;
  variant?: BadgeVariant;
}) {
  return <Badge variant={variant}>{label}</Badge>;
}
