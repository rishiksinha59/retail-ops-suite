import type { Permission, Role } from '@/types/domain';
import type { AuthContext } from '@/types/auth';
import { AppError } from '@/lib/utils/errors';

export const ROLE_PERMISSIONS: Readonly<Record<Role, readonly Permission[]>> = {
  ADMIN: [
    'dashboard:read',
    'inventory:read',
    'inventory:write',
    'inventory:adjust',
    'customer:read',
    'customer:write',
    'order:read',
    'order:create',
    'order:submit',
    'order:approve',
    'order:reject',
    'order:cancel',
    'order:pack',
    'order:dispatch',
    'order:deliver',
    'assistant:query',
    'ai:usage:read',
  ],
  SALES: [
    'dashboard:read',
    'inventory:read',
    'customer:read',
    'customer:write',
    'order:read',
    'order:create',
    'order:submit',
    'assistant:query',
    'ai:usage:read',
  ],
  WAREHOUSE: [
    'dashboard:read',
    'inventory:read',
    'customer:read',
    'order:read',
    'order:pack',
    'order:dispatch',
    'order:deliver',
    'assistant:query',
    'ai:usage:read',
  ],
};

export function hasPermission(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function requirePermission(
  ctx: AuthContext,
  permission: Permission,
  targetTenantId?: string
): void {
  if (!ctx.user?.id || !ctx.tenantId) {
    throw new AppError('Authentication required.', 401, 'UNAUTHENTICATED');
  }

  if (targetTenantId !== undefined && targetTenantId !== ctx.tenantId) {
    throw new AppError(
      'Cross-tenant access denied.',
      403,
      'TENANT_ACCESS_DENIED'
    );
  }

  if (!hasPermission(ctx.user.role, permission)) {
    throw new AppError(
      `Role ${ctx.user.role} lacks permission: ${permission}.`,
      403,
      'FORBIDDEN'
    );
  }
}

export const ROLE_LABELS: Readonly<Record<Role, string>> = {
  ADMIN: 'Admin',
  SALES: 'Sales',
  WAREHOUSE: 'Warehouse',
};
