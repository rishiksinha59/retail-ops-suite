import { describe, expect, it } from 'vitest';
import bcrypt from 'bcryptjs';
import {
  hasPermission,
  requirePermission,
} from '@/lib/permissions/permissions';
import { loginSchema } from '@/lib/validation/common';
import { AppError } from '@/lib/utils/errors';
import type { AuthContext } from '@/types/auth';

function makeContext(role: 'ADMIN' | 'SALES' | 'WAREHOUSE', tenantId = 'cmp_a'): AuthContext {
  return {
    tenantId,
    user: {
      id: `usr_${role.toLowerCase()}`,
      email: `${role.toLowerCase()}@test.demo`,
      name: `Test ${role}`,
      role,
      tenantId,
      tenantName: 'Test Co',
      tenantSlug: 'test-co',
      currency: 'INR',
    },
  };
}

describe('RBAC permissions & requirePermission', () => {
  it('grants Admin approval and inventory adjustment permissions', () => {
    const admin = makeContext('ADMIN');
    expect(hasPermission('ADMIN', 'order:approve')).toBe(true);
    expect(hasPermission('ADMIN', 'inventory:adjust')).toBe(true);
    expect(() => requirePermission(admin, 'order:approve')).not.toThrow();
    expect(() => requirePermission(admin, 'inventory:adjust')).not.toThrow();
  });

  it('prevents Sales from approving, rejecting, packing, dispatching, or adjusting stock', () => {
    const sales = makeContext('SALES');
    expect(() => requirePermission(sales, 'order:create')).not.toThrow();
    expect(() => requirePermission(sales, 'order:submit')).not.toThrow();
    expect(() => requirePermission(sales, 'order:approve')).toThrow(AppError);
    expect(() => requirePermission(sales, 'order:dispatch')).toThrow(AppError);
    expect(() => requirePermission(sales, 'inventory:adjust')).toThrow(AppError);
  });

  it('prevents Warehouse from creating/approving orders or editing inventory', () => {
    const wh = makeContext('WAREHOUSE');
    expect(() => requirePermission(wh, 'order:pack')).not.toThrow();
    expect(() => requirePermission(wh, 'order:dispatch')).not.toThrow();
    expect(() => requirePermission(wh, 'order:deliver')).not.toThrow();
    expect(() => requirePermission(wh, 'order:approve')).toThrow(AppError);
    expect(() => requirePermission(wh, 'order:create')).toThrow(AppError);
    expect(() => requirePermission(wh, 'inventory:write')).toThrow(AppError);
  });

  it('blocks cross-tenant targetTenantId access with 403', () => {
    const adminA = makeContext('ADMIN', 'cmp_meridian');
    try {
      requirePermission(adminA, 'inventory:read', 'cmp_northstar');
      expect.unreachable('Expected cross-tenant check to throw');
    } catch (err) {
      expect(err).toBeInstanceOf(AppError);
      expect((err as AppError).statusCode).toBe(403);
      expect((err as AppError).code).toBe('TENANT_ACCESS_DENIED');
    }
  });
});

describe('Authentication validation & password hashing', () => {
  it('validates login email normalization and password presence', () => {
    const valid = loginSchema.safeParse({
      email: '  ADMIN@Meridian.demo ',
      password: 'secret',
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.email).toBe('admin@meridian.demo');
    }

    expect(loginSchema.safeParse({ email: 'not-an-email', password: 'x' }).success).toBe(false);
    expect(loginSchema.safeParse({ email: 'a@b.com', password: '' }).success).toBe(false);
  });

  it('hashes and verifies passwords via bcryptjs', async () => {
    const hash = await bcrypt.hash('Cadence@2026!', 10);
    expect(hash).not.toBe('Cadence@2026!');
    expect(await bcrypt.compare('Cadence@2026!', hash)).toBe(true);
    expect(await bcrypt.compare('WrongPass', hash)).toBe(false);
  });
});
