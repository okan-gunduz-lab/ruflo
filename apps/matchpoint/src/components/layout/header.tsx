'use client';

import { useRouter } from 'next/navigation';
import { ChevronLeftIcon } from '@heroicons/react/24/outline';

interface HeaderProps {
  title: string;
  subtitle?: string;
  back?: boolean;
  action?: React.ReactNode;
  large?: boolean;
}

/** Sticky top app bar. `large` renders an Airbnb-style oversized title. */
export function Header({ title, subtitle, back = false, action, large = false }: HeaderProps) {
  const router = useRouter();

  return (
    <header className="sticky top-0 z-30 bg-ink-50/80 backdrop-blur-lg">
      <div className="flex items-center gap-2 px-4 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))]">
        {back && (
          <button
            onClick={() => router.back()}
            className="-ml-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-ink-700 shadow-sm"
            aria-label="Zurück"
          >
            <ChevronLeftIcon className="h-5 w-5" strokeWidth={2.5} />
          </button>
        )}
        <div className="min-w-0 flex-1">
          {!large && <h1 className="truncate text-lg font-bold text-ink-900">{title}</h1>}
          {subtitle && !large && <p className="truncate text-xs text-ink-500">{subtitle}</p>}
        </div>
        {action}
      </div>
      {large && (
        <div className="px-4 pb-3">
          <h1 className="text-[28px] font-extrabold tracking-tight text-ink-900">{title}</h1>
          {subtitle && <p className="mt-0.5 text-sm text-ink-500">{subtitle}</p>}
        </div>
      )}
    </header>
  );
}
