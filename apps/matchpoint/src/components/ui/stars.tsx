'use client';

import { StarIcon } from '@heroicons/react/24/solid';
import { cn } from '@/lib/utils';

interface StarsProps {
  value: number;
  onChange?: (value: number) => void;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const sizeCls = { sm: 'h-4 w-4', md: 'h-6 w-6', lg: 'h-9 w-9' };

export function Stars({ value, onChange, size = 'md', className }: StarsProps) {
  const readOnly = !onChange;
  return (
    <div className={cn('flex items-center gap-1', className)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          disabled={readOnly}
          onClick={() => onChange?.(n)}
          className={cn(!readOnly && 'transition-transform active:scale-90', readOnly && 'cursor-default')}
          aria-label={`${n} Sterne`}
        >
          <StarIcon className={cn(sizeCls[size], n <= value ? 'text-amber-400' : 'text-ink-200')} />
        </button>
      ))}
    </div>
  );
}
