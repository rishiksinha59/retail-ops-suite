'use client';

import { useRef, useState } from 'react';
import { HiOutlineMagnifyingGlass, HiOutlineXMark } from 'react-icons/hi2';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils/cn';

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel: string;
  className?: string;
}

export function SearchInput({
  value,
  onChange,
  placeholder = 'Search…',
  ariaLabel,
  className,
}: SearchInputProps) {
  const [draft, setDraft] = useState(value);
  const timerRef = useRef<number | null>(null);

  const scheduleChange = (next: string) => {
    setDraft(next);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      onChange(next);
    }, 260);
  };

  const clearNow = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    setDraft('');
    onChange('');
  };

  return (
    <div className={cn('relative w-full', className)}>
      <HiOutlineMagnifyingGlass
        aria-hidden="true"
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
      />
      <Input
        type="search"
        value={draft}
        onChange={(e) => scheduleChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        enterKeyHint="search"
        className="h-9 pl-9 pr-8"
      />
      {draft && (
        <button
          type="button"
          onClick={clearNow}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
        >
          <HiOutlineXMark className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
