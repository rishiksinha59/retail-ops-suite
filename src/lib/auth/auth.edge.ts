import type { NextAuthConfig } from 'next-auth';
import type { Role } from '@/types/domain';

const PROTECTED_PREFIXES = ['/dashboard', '/inventory', '/orders', '/assistant'];

export const authEdgeConfig: NextAuthConfig = {
  secret: process.env.AUTH_SECRET,
  trustHost: true,
  session: {
    strategy: 'jwt',
    maxAge: 8 * 60 * 60,
  },
  pages: {
    signIn: '/login',
  },
  cookies: {
    sessionToken: {
      name:
        process.env.NODE_ENV === 'production'
          ? '__Secure-cadence.session-token'
          : 'cadence.session-token',
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: process.env.NODE_ENV === 'production',
      },
    },
  },
  providers: [],
  callbacks: {
    authorized({ auth, request }) {
      const pathname = request.nextUrl.pathname;
      const isProtected = PROTECTED_PREFIXES.some(
        (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
      );
      if (isProtected) {
        return Boolean(auth?.user?.id && auth?.user?.tenantId);
      }
      return true;
    },
    jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
        token.role = user.role;
        token.tenantId = user.tenantId;
        token.tenantName = user.tenantName;
        token.tenantSlug = user.tenantSlug;
        token.currency = user.currency;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub;
        session.user.role = token.role as Role;
        session.user.tenantId = String(token.tenantId ?? '');
        session.user.tenantName = String(token.tenantName ?? '');
        session.user.tenantSlug = String(token.tenantSlug ?? '');
        session.user.currency = String(token.currency ?? 'INR');
      }
      return session;
    },
  },
};
