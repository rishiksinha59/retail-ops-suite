'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { HiOutlineArrowTopRightOnSquare, HiOutlineBuildingOffice2 } from 'react-icons/hi2';
import { AppLogo } from '@/components/shared/AppLogo';
import { SUITE_NAV_ITEMS } from '@/lib/utils/navigation';
import { ROLE_LABELS } from '@/lib/permissions/permissions';
import type { AuthUser } from '@/types/auth';
import { NAV_ICONS } from './nav-icons';

interface SidebarContentProps {
  user: AuthUser;
  onNavigate?: () => void;
}

export function SidebarContent({ user, onNavigate }: SidebarContentProps) {
  const pathname = usePathname();
  const suiteLinks = SUITE_NAV_ITEMS.filter((i) => i.group === 'suite');
  const externalLinks = SUITE_NAV_ITEMS.filter((i) => i.group === 'external');

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-[60px] items-center px-5 border-b border-white/10">
        <Link href="/dashboard" onClick={onNavigate}>
          <AppLogo tone="light" />
        </Link>
      </div>

      <div className="mx-3 mt-4 rounded-lg border border-white/10 bg-white/5 px-3 py-2.5">
        <div className="flex items-center gap-2 text-xs text-slate-300">
          <HiOutlineBuildingOffice2 className="h-4 w-4 shrink-0 text-indigo-300" />
          <span className="truncate font-medium text-white">{user.tenantName}</span>
        </div>
        <p className="mt-1 pl-6 text-[11px] text-slate-400">
          Role: {ROLE_LABELS[user.role]}
        </p>
      </div>

      <nav aria-label="Suite navigation" className="mt-5 flex-1 px-3">
        <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
          Operations
        </p>
        <ul className="flex flex-col gap-1">
          {suiteLinks.map((item) => {
            const Icon = NAV_ICONS[item.iconKey];
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <li key={item.id}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  data-active={isActive}
                  aria-current={isActive ? 'page' : undefined}
                  className="nav-link"
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" />
                  <span>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>

        <p className="mb-2 mt-6 px-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
          Public Storefront
        </p>
        <ul className="flex flex-col gap-1">
          {externalLinks.map((item) => {
            const Icon = NAV_ICONS[item.iconKey];
            return (
              <li key={item.id}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  className="nav-link justify-between"
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-[18px] w-[18px] shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  <HiOutlineArrowTopRightOnSquare className="h-3.5 w-3.5 text-slate-500" />
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-white/10 px-4 py-3 text-[11px] text-slate-400">
        Tenant-isolated workspace · <span className="font-mono text-slate-300">{user.tenantSlug}</span>
      </div>
    </div>
  );
}
