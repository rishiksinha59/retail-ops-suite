'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { HiOutlineSquares2X2, HiOutlineArrowTopRightOnSquare } from 'react-icons/hi2';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { SUITE_NAV_ITEMS } from '@/lib/utils/navigation';
import { NAV_ICONS } from './nav-icons';

export function AppSwitcher() {
  const pathname = usePathname();
  const activeItem = SUITE_NAV_ITEMS.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
  );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="h-9 gap-2 px-3 text-slate-700"
          aria-label="Switch suite application"
        >
          <HiOutlineSquares2X2 className="h-4 w-4 text-slate-500" />
          <span className="hidden sm:inline">
            {activeItem ? activeItem.label : 'Apps'}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-72">
        <DropdownMenuLabel>Cadence Suite Apps</DropdownMenuLabel>
        <div className="flex flex-col gap-0.5">
          {SUITE_NAV_ITEMS.map((item) => {
            const Icon = NAV_ICONS[item.iconKey];
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <DropdownMenuItem key={item.id} asChild>
                <Link
                  href={item.href}
                  className={isActive ? 'bg-indigo-50/80 text-indigo-900' : ''}
                >
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white"
                    style={{ backgroundColor: item.accent }}
                    aria-hidden="true"
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="flex items-center gap-1.5 text-sm font-medium leading-tight">
                      {item.label}
                      {item.group === 'external' && (
                        <HiOutlineArrowTopRightOnSquare className="h-3 w-3 text-slate-400" />
                      )}
                    </span>
                    <span className="truncate text-xs text-slate-500">
                      {item.description}
                    </span>
                  </span>
                </Link>
              </DropdownMenuItem>
            );
          })}
        </div>
        <DropdownMenuSeparator />
        <p className="px-2.5 py-1 text-[11px] text-slate-500">
          Single login shared across Inventory, Orders &amp; AI.
        </p>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
