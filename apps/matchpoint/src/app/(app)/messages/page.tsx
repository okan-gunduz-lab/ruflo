'use client';

import { useRouter } from 'next/navigation';
import { ChatBubbleLeftRightIcon, ChevronRightIcon } from '@heroicons/react/24/outline';
import { Header } from '@/components/layout/header';
import { Card, CardBody } from '@/components/ui/card';
import { Avatar } from '@/components/ui/avatar';
import { CardSkeletonList } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { useMyMatches } from '@/features/matches/hooks';
import { useProfile } from '@/hooks/use-session';
import { formatDateShort } from '@/lib/utils';

export default function MessagesPage() {
  const router = useRouter();
  const { data: me } = useProfile();
  const matches = useMyMatches();

  const chats = (matches.data ?? []).filter((m) => m.status !== 'abgesagt');

  return (
    <div>
      <Header large title="Nachrichten" subtitle="Deine Gegner-Chats" />
      <div className="px-4 pb-4">
        {matches.isLoading ? (
          <CardSkeletonList count={4} />
        ) : chats.length === 0 ? (
          <EmptyState
            icon={<ChatBubbleLeftRightIcon className="h-8 w-8" />}
            title="Noch keine Chats"
            description="Sobald du ein Spiel bestätigst, entsteht automatisch ein Chat mit dem Gegner-Trainer."
          />
        ) : (
          <div className="space-y-2">
            {chats.map((m) => {
              const iAmHome = me?.id === m.home_coach_id;
              const opponent = iAmHome ? m.away_coach : m.home_coach;
              const opponentTeam = iAmHome ? m.away_team?.name : m.home_team?.name;
              return (
                <Card key={m.id} interactive onClick={() => router.push(`/messages/${m.id}`)}>
                  <CardBody className="flex items-center gap-3 py-3">
                    <Avatar name={opponent?.name} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold text-ink-900">{opponent?.name ?? 'Trainer'}</p>
                      <p className="truncate text-xs text-ink-500">
                        {opponentTeam ?? 'Testspiel'} · {formatDateShort(m.match_date)}
                      </p>
                    </div>
                    <ChevronRightIcon className="h-5 w-5 text-ink-300" />
                  </CardBody>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
