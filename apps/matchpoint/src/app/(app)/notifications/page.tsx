'use client';

import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  BellIcon,
  UserPlusIcon,
  CheckBadgeIcon,
  XCircleIcon,
  ChatBubbleLeftRightIcon,
  StarIcon,
} from '@heroicons/react/24/outline';
import { Header } from '@/components/layout/header';
import { Card, CardBody } from '@/components/ui/card';
import { CardSkeletonList } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { useNotifications, useMarkAllRead, useMarkRead } from '@/features/notifications/hooks';
import { timeAgo } from '@/lib/utils';
import type { NotificationType } from '@/types';

const ICONS: Record<NotificationType, typeof BellIcon> = {
  new_application: UserPlusIcon,
  new_opponent: BellIcon,
  match_confirmed: CheckBadgeIcon,
  match_cancelled: XCircleIcon,
  message_received: ChatBubbleLeftRightIcon,
  rating_received: StarIcon,
  tournament: BellIcon,
};

export default function NotificationsPage() {
  const router = useRouter();
  const { data, isLoading } = useNotifications();
  const markAll = useMarkAllRead();
  const markOne = useMarkRead();

  function go(n: { data: Record<string, unknown>; id: string }) {
    markOne.mutate(n.id);
    const d = n.data;
    if (d.match_id) router.push(`/matches/${d.match_id}`);
    else if (d.request_id) router.push(`/requests/${d.request_id}`);
  }

  return (
    <div>
      <Header
        large
        title="Mitteilungen"
        back
        action={
          (data ?? []).some((n) => !n.read) ? (
            <button className="text-sm font-semibold text-brand-600" onClick={() => markAll.mutate()}>
              Alle gelesen
            </button>
          ) : undefined
        }
      />
      <div className="px-4 pb-4">
        {isLoading ? (
          <CardSkeletonList count={5} />
        ) : (data ?? []).length === 0 ? (
          <EmptyState icon={<BellIcon className="h-8 w-8" />} title="Keine Mitteilungen" description="Hier erscheinen neue Gegner, Interessenten und Nachrichten." />
        ) : (
          <div className="space-y-2">
            {(data ?? []).map((n) => {
              const Icon = ICONS[n.type] ?? BellIcon;
              return (
                <motion.div key={n.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}>
                  <Card interactive onClick={() => go(n)} className={n.read ? '' : 'ring-2 ring-brand-100'}>
                    <CardBody className="flex items-start gap-3 py-3">
                      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${n.read ? 'bg-ink-100 text-ink-500' : 'bg-brand-50 text-brand-600'}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-ink-900">{n.title}</p>
                        {n.body && <p className="text-sm text-ink-500">{n.body}</p>}
                        <p className="mt-1 text-xs text-ink-400">{timeAgo(n.created_at)}</p>
                      </div>
                      {!n.read && <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-brand-500" />}
                    </CardBody>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
