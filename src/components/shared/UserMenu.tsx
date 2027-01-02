'use client';

import { useTransition } from 'react';
import { HiOutlineArrowRightOnRectangle, HiOutlineBuildingOffice2 } from 'react-icons/hi2';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { RoleBadge } from '@/components/shared/StatusBadge';
import { logoutAction } from '@/features/auth/actions';
import type { AuthUser } from '@/types/auth';

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function UserMenu({ user }: { user: AuthUser }) {
  const [isPending, startTransition] = useTransition();

  const handleSignOut = (event: Event) => {
    event.preventDefault();
    startTransition(async () => {
      await logoutAction();
    });
  };

  return (
    <>
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex items-center gap-2.5 rounded-lg border border-transparent px-2 py-1 text-left transition-colors hover:border-border hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
          aria-label={`Account menu for ${user.name}`}
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">
            {getInitials(user.name)}
          </span>
          <span className="hidden min-w-0 flex-col md:flex">
            <span className="truncate text-sm font-medium leading-tight text-slate-900">
              {user.name}
            </span>
            <span className="truncate text-xs text-slate-500">{user.email}</span>
          </span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-sm font-semibold text-slate-900">
                {user.name}
              </span>
              <RoleBadge role={user.role} />
            </div>
            <span className="truncate text-xs text-slate-500">{user.email}</span>
            <div className="mt-1 flex items-center gap-1.5 rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-700">
              <HiOutlineBuildingOffice2 className="h-3.5 w-3.5 shrink-0 text-slate-500" />
              <span className="truncate">{user.tenantName}</span>
            </div>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          disabled={isPending}
          onSelect={handleSignOut}
          className="text-red-700 focus:bg-red-50 focus:text-red-700"
        >
          <HiOutlineArrowRightOnRectangle className="h-4 w-4" />
          <span>{isPending ? 'Signing out…' : 'Sign out'}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
    {isPending && (
      <div
        role="status"
        aria-live="polite"
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/25 backdrop-blur-[2px]"
      >
        <div className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-slate-800 shadow-lg">
          Signing out…
        </div>
      </div>
    )}
  </>
  );
}
