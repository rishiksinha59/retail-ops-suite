'use client';

import Link from 'next/link';
import { HiOutlineChevronLeft, HiOutlineChevronRight } from 'react-icons/hi2';
import { Button } from '@/components/ui/button';
import { formatNumber } from '@/lib/utils/format';

interface PaginationProps {
  page: number;
  totalPages: number;
  total: number;
  pageSize: number;
  buildHref: (targetPage: number) => string;
}

export function Pagination({
  page,
  totalPages,
  total,
  pageSize,
  buildHref,
}: PaginationProps) {
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(total, page * pageSize);

  return (
    <nav
      aria-label="Pagination"
      className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="text-xs text-slate-600 tabular-nums">
        Showing <span className="font-medium text-slate-900">{formatNumber(start)}</span>
        {' – '}
        <span className="font-medium text-slate-900">{formatNumber(end)}</span> of{' '}
        <span className="font-medium text-slate-900">{formatNumber(total)}</span> records
      </p>

      <div className="flex items-center gap-2">
        <span className="mr-1 text-xs text-slate-500 tabular-nums">
          Page {page} of {totalPages}
        </span>
        {page > 1 ? (
          <Button asChild variant="outline" size="sm">
            <Link href={buildHref(page - 1)}>
              <HiOutlineChevronLeft className="h-3.5 w-3.5" />
              Previous
            </Link>
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled>
            <HiOutlineChevronLeft className="h-3.5 w-3.5" />
            Previous
          </Button>
        )}
        {page < totalPages ? (
          <Button asChild variant="outline" size="sm">
            <Link href={buildHref(page + 1)}>
              Next
              <HiOutlineChevronRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled>
            Next
            <HiOutlineChevronRight className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>
    </nav>
  );
}
