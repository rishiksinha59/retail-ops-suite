import { Badge } from '@/components/ui/badge';
import type { StockMovementType } from '@/types/domain';
import type { StockHealth } from '@/types/inventory';

const HEALTH_MAP: Record<StockHealth, { label: string; variant: 'success' | 'warning' | 'danger' }> = {
  healthy: { label: 'Healthy', variant: 'success' },
  low: { label: 'Low stock', variant: 'warning' },
  out: { label: 'Out of stock', variant: 'danger' },
};

const MOVEMENT_MAP: Record<
  StockMovementType,
  { label: string; variant: 'default' | 'neutral' | 'success' | 'warning' | 'danger' | 'info' }
> = {
  INITIAL: { label: 'Opening', variant: 'neutral' },
  ADJUSTMENT: { label: 'Adjustment', variant: 'info' },
  RESERVE: { label: 'Reserved', variant: 'warning' },
  RELEASE: { label: 'Released', variant: 'success' },
  DISPATCH: { label: 'Dispatched', variant: 'danger' },
};

export function StockHealthBadge({ health }: { health: StockHealth }) {
  const cfg = HEALTH_MAP[health];
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function MovementTypeBadge({ type }: { type: StockMovementType }) {
  const cfg = MOVEMENT_MAP[type];
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}
