import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  HiOutlineArrowRight,
  HiOutlineLockClosed,
  HiOutlineServerStack,
  HiOutlineBuildingOffice2,
} from 'react-icons/hi2';
import { AppLogo } from '@/components/shared/AppLogo';
import { LoginForm } from '@/components/shared/LoginForm';
import { getAuthContext } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

const HIGHLIGHTS = [
  {
    id: 'isolation',
    title: 'Strict tenant isolation',
    description:
      'Every database read and write derives company scope from verified server membership.',
    icon: HiOutlineBuildingOffice2,
  },
  {
    id: 'rbac',
    title: 'Server-enforced RBAC',
    description:
      'Admin, Sales, and Warehouse permissions are validated on every Route Handler and Server Action.',
    icon: HiOutlineLockClosed,
  },
  {
    id: 'acid',
    title: 'Transactional stock ledger',
    description:
      'Inventory reservations and deductions run inside MongoDB replica-set transactions.',
    icon: HiOutlineServerStack,
  },
];

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const ctx = await getAuthContext();
  if (ctx) {
    redirect('/dashboard');
  }

  const resolvedParams = await searchParams;
  const rawCallback = resolvedParams.callbackUrl ?? '/dashboard';
  const callbackUrl =
    rawCallback.startsWith('/') && !rawCallback.startsWith('//')
      ? rawCallback
      : '/dashboard';

  return (
    <div className="auth-layout">
      <aside className="auth-brand-panel">
        <div className="flex items-center justify-between">
          <AppLogo tone="light" />
          <Link
            href="/brand"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10"
          >
            <span>Explore Soraia Brand</span>
            <HiOutlineArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="max-w-md space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-indigo-300">
              B2B Supply Chain Ecosystem
            </p>
            <h2 className="text-3xl font-semibold leading-tight tracking-tight text-white">
              One login. Two connected apps. Zero overselling.
            </h2>
            <p className="text-sm leading-relaxed text-slate-300">
              Cadence unifies multi-warehouse Inventory, retail Orders fulfillment,
              and grounded AI operations analytics for wholesale suppliers.
            </p>
          </div>

          <ul className="space-y-4">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.id} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-500/20 text-indigo-300">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-medium text-white">{item.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                      {item.description}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <p className="text-xs text-slate-500">
          Cadence Retail Ops Suite · Multi-tenant demo environment
        </p>
      </aside>

      <main className="auth-form-panel">
        <div className="mb-8 flex w-full max-w-[440px] items-center justify-between lg:hidden">
          <AppLogo tone="dark" />
          <Link
            href="/brand"
            className="text-xs font-medium text-indigo-600 hover:underline"
          >
            Soraia Brand →
          </Link>
        </div>
        <LoginForm callbackUrl={callbackUrl} />
      </main>
    </div>
  );
}
