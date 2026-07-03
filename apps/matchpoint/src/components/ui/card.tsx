'use client';

import { motion, type HTMLMotionProps } from 'framer-motion';
import { cn } from '@/lib/utils';

interface CardProps extends Omit<HTMLMotionProps<'div'>, 'ref'> {
  interactive?: boolean;
  as?: 'div' | 'article' | 'section';
}

export function Card({ interactive = false, className, children, ...props }: CardProps) {
  return (
    <motion.div
      whileTap={interactive ? { scale: 0.98 } : undefined}
      className={cn(
        'rounded-3xl bg-white shadow-card',
        interactive && 'cursor-pointer transition-shadow hover:shadow-card-hover active:shadow-card',
        className,
      )}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function CardBody({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn('p-4', className)}>{children}</div>;
}
