import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import { getDb } from '@/lib/db/client';
import { getCollections } from '@/lib/db/collections';
import { loginSchema } from '@/lib/validation/common';
import { authEdgeConfig } from './auth.edge';

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authEdgeConfig,
  providers: [
    Credentials({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) {
          return null;
        }

        const db = await getDb();
        const cols = getCollections(db);
        const user = await cols.users.findOne(
          { email: parsed.data.email, isActive: true },
          {
            projection: {
              _id: 1,
              email: 1,
              name: 1,
              role: 1,
              tenantId: 1,
              passwordHash: 1,
            },
          }
        );

        if (!user) {
          return null;
        }

        const isValidPassword = await bcrypt.compare(
          parsed.data.password,
          user.passwordHash
        );
        if (!isValidPassword) {
          return null;
        }

        const company = await cols.companies.findOne(
          { _id: user.tenantId },
          { projection: { _id: 1, name: 1, slug: 1, currency: 1 } }
        );
        if (!company) {
          return null;
        }

        return {
          id: user._id,
          email: user.email,
          name: user.name,
          role: user.role,
          tenantId: company._id,
          tenantName: company.name,
          tenantSlug: company.slug,
          currency: company.currency,
        };
      },
    }),
  ],
});
