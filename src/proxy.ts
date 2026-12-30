import NextAuth from 'next-auth';
import { authEdgeConfig } from '@/lib/auth/auth.edge';

const { auth } = NextAuth(authEdgeConfig);

export const proxy = auth;

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/inventory/:path*',
    '/orders/:path*',
    '/assistant/:path*',
  ],
};
