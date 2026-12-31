import type { OrderStatus, Permission, Role } from '@/types/domain';
import type { OrderAction } from '@/types/orders';
import { hasPermission } from '@/lib/permissions/permissions';

export interface TransitionRule {
  action: OrderAction;
  label: string;
  allowedFrom: readonly OrderStatus[];
  targetStatus: OrderStatus;
  permission: Permission;
  stockEffect: 'NONE' | 'RESERVE' | 'RELEASE' | 'DISPATCH';
}

export const ORDER_TRANSITION_RULES: Readonly<Record<OrderAction, TransitionRule>> = {
  SUBMIT: {
    action: 'SUBMIT',
    label: 'Submit for approval',
    allowedFrom: ['DRAFT'],
    targetStatus: 'SUBMITTED',
    permission: 'order:submit',
    stockEffect: 'NONE',
  },
  APPROVE: {
    action: 'APPROVE',
    label: 'Approve & reserve stock',
    allowedFrom: ['SUBMITTED'],
    targetStatus: 'APPROVED',
    permission: 'order:approve',
    stockEffect: 'RESERVE',
  },
  REJECT: {
    action: 'REJECT',
    label: 'Reject order',
    allowedFrom: ['SUBMITTED'],
    targetStatus: 'REJECTED',
    permission: 'order:reject',
    stockEffect: 'NONE',
  },
  PACK: {
    action: 'PACK',
    label: 'Mark packed',
    allowedFrom: ['APPROVED'],
    targetStatus: 'PACKED',
    permission: 'order:pack',
    stockEffect: 'NONE',
  },
  DISPATCH: {
    action: 'DISPATCH',
    label: 'Dispatch & deduct stock',
    allowedFrom: ['PACKED'],
    targetStatus: 'DISPATCHED',
    permission: 'order:dispatch',
    stockEffect: 'DISPATCH',
  },
  DELIVER: {
    action: 'DELIVER',
    label: 'Mark delivered',
    allowedFrom: ['DISPATCHED'],
    targetStatus: 'DELIVERED',
    permission: 'order:deliver',
    stockEffect: 'NONE',
  },
  CANCEL: {
    action: 'CANCEL',
    label: 'Cancel & release stock',
    allowedFrom: ['APPROVED', 'PACKED'],
    targetStatus: 'CANCELLED',
    permission: 'order:cancel',
    stockEffect: 'RELEASE',
  },
};

export const ORDER_TIMELINE_STEPS: readonly OrderStatus[] = [
  'DRAFT',
  'SUBMITTED',
  'APPROVED',
  'PACKED',
  'DISPATCHED',
  'DELIVERED',
];

export const WAREHOUSE_VISIBLE_STATUSES: readonly OrderStatus[] = [
  'APPROVED',
  'PACKED',
  'DISPATCHED',
  'DELIVERED',
  'CANCELLED',
];

export function getAvailableActions(
  status: OrderStatus,
  role: Role
): TransitionRule[] {
  return Object.values(ORDER_TRANSITION_RULES).filter(
    (rule) =>
      rule.allowedFrom.includes(status) && hasPermission(role, rule.permission)
  );
}
