'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircleIcon, ExclamationCircleIcon, InformationCircleIcon } from '@heroicons/react/24/solid';
import { useUIStore } from '@/stores/ui-store';
import { cn } from '@/lib/utils';

const config = {
  success: { icon: CheckCircleIcon, cls: 'text-brand-500' },
  error: { icon: ExclamationCircleIcon, cls: 'text-red-500' },
  info: { icon: InformationCircleIcon, cls: 'text-blue-500' },
};

export function ToastViewport() {
  const toasts = useUIStore((s) => s.toasts);
  const remove = useUIStore((s) => s.removeToast);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-[60] mx-auto flex max-w-app flex-col items-center gap-2 px-4">
      <AnimatePresence>
        {toasts.map((t) => {
          const { icon: Icon, cls } = config[t.variant];
          return (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: -20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              onClick={() => remove(t.id)}
              className="pointer-events-auto flex w-full items-center gap-3 rounded-2xl bg-ink-900 px-4 py-3 text-white shadow-card-hover"
            >
              <Icon className={cn('h-5 w-5 shrink-0', cls)} />
              <span className="text-sm font-medium">{t.message}</span>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
