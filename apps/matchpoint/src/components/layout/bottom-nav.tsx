'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  MagnifyingGlassIcon,
  PlusIcon,
  TrophyIcon,
  ChatBubbleOvalLeftEllipsisIcon,
  UserIcon,
} from '@heroicons/react/24/outline';
import {
  MagnifyingGlassIcon as MagnifyingGlassSolid,
  TrophyIcon as TrophySolid,
  ChatBubbleOvalLeftEllipsisIcon as ChatSolid,
  UserIcon as UserSolid,
} from '@heroicons/react/24/solid';
import { cn } from '@/lib/utils';
import { useUnreadCounts } from '@/features/notifications/hooks';

const items = [
  { href: '/search', label: 'Suche', icon: MagnifyingGlassIcon, active: MagnifyingGlassSolid },
  { href: '/matches', label: 'Matches', icon: TrophyIcon, active: TrophySolid },
  { href: '/create', label: 'Erstellen', icon: PlusIcon, active: PlusIcon, primary: true },
  { href: '/messages', label: 'Chats', icon: ChatBubbleOvalLeftEllipsisIcon, active: ChatSolid },
  { href: '/profile', label: 'Profil', icon: UserIcon, active: UserSolid },
];

export function BottomNav() {
  const pathname = usePathname();
  const { messages } = useUnreadCounts();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-app border-t border-ink-100 bg-white/90 shadow-nav backdrop-blur-lg">
      <div className="flex items-stretch justify-around px-2 pb-[env(safe-area-inset-bottom)] pt-1.5">
        {items.map((item) => {
          const isActive = pathname.startsWith(item.href);

          if (item.primary) {
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex flex-1 items-center justify-center"
                aria-label={item.label}
              >
                <motion.span
                  whileTap={{ scale: 0.9 }}
                  className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-500 text-white shadow-md shadow-brand-500/30"
                >
                  <PlusIcon className="h-7 w-7" strokeWidth={2.5} />
                </motion.span>
              </Link>
            );
          }

          const Icon = isActive ? item.active : item.icon;
          const showBadge = item.href === '/messages' && messages > 0;

          return (
            <Link
              key={item.href}
              href={item.href}
              className="relative flex flex-1 flex-col items-center justify-center gap-0.5 py-1.5"
            >
              <span className="relative">
                <Icon
                  className={cn('h-6 w-6 transition-colors', isActive ? 'text-brand-600' : 'text-ink-400')}
                />
                {showBadge && (
                  <span className="absolute -right-1.5 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                    {messages > 9 ? '9+' : messages}
                  </span>
                )}
              </span>
              <span
                className={cn(
                  'text-[10px] font-semibold transition-colors',
                  isActive ? 'text-brand-600' : 'text-ink-400',
                )}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
