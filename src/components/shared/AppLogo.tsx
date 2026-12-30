import { cn } from '@/lib/utils/cn';

interface AppLogoProps {
  tone?: 'light' | 'dark';
  compact?: boolean;
  className?: string;
}

export function AppLogo({
  tone = 'dark',
  compact = false,
  className,
}: AppLogoProps) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <span
        aria-hidden="true"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#3b4fe4] text-white shadow-sm"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4 7.5 12 3l8 4.5-8 4.5-8-4.5Z" />
          <path d="M4 12.5 12 17l8-4.5" />
          <path d="M4 17 12 21.5 20 17" />
        </svg>
      </span>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span
            className={cn(
              'text-[15px] font-semibold tracking-tight',
              tone === 'light' ? 'text-white' : 'text-slate-900'
            )}
          >
            Cadence
          </span>
          <span
            className={cn(
              'mt-0.5 text-[10px] font-medium uppercase tracking-[0.12em]',
              tone === 'light' ? 'text-slate-400' : 'text-slate-500'
            )}
          >
            Retail Ops
          </span>
        </div>
      )}
    </div>
  );
}
