import type { DefaultSession } from 'next-auth';
import type { Role } from './domain';

declare module 'next-auth' {
  interface User {
    id: string;
    email: string;
    name: string;
    role: Role;
    tenantId: string;
    tenantName: string;
    tenantSlug: string;
    currency: string;
  }

  interface Session {
    user: {
      id: string;
      email: string;
      name: string;
      role: Role;
      tenantId: string;
      tenantName: string;
      tenantSlug: string;
      currency: string;
    } & DefaultSession['user'];
  }
}
