import type { Role } from './domain';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  tenantId: string;
  tenantName: string;
  tenantSlug: string;
  currency: string;
}

export interface AuthContext {
  user: AuthUser;
  tenantId: string;
}
