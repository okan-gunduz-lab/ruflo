'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { TrophyIcon } from '@heroicons/react/24/outline';
import { Header } from '@/components/layout/header';
import { Segmented } from '@/components/ui/segmented';
import { CardSkeletonList } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';
import { RequestCard } from '@/features/requests/components/request-card';
import { MatchCard } from '@/features/matches/components/match-card';
import { useMyRequests } from '@/features/requests/hooks';
import { useMyMatches } from '@/features/matches/hooks';

type Tab = 'open' | 'confirmed' | 'past' | 'cancelled';

const tabs = [
  { value: 'open' as const, label: 'Offen' },
  { value: 'confirmed' as const, label: 'Bestätigt' },
  { value: 'past' as const, label: 'Vergangen' },
  { value: 'cancelled' as const, label: 'Abgesagt' },
];

function MatchesInner() {
  const router = useRouter();
  const params = useSearchParams();
  const [tab, setTab] = useState<Tab>((params.get('tab') as Tab) || 'open');

  const myRequests = useMyRequests();
  const matches = useMyMatches();
  const today = new Date().toISOString().slice(0, 10);

  const openRequests = (myRequests.data ?? []).filter((r) => r.status === 'offen');
  const confirmed = (matches.data ?? []).filter((m) => m.status === 'bestaetigt' && m.match_date >= today);
  const past = (matches.data ?? []).filter((m) => m.status !== 'abgesagt' && m.match_date < today);
  const cancelled = (matches.data ?? []).filter((m) => m.status === 'abgesagt');

  const loading = myRequests.isLoading || matches.isLoading;

  return (
    <div>
      <Header large title="Meine Spiele" />
      <div className="px-4 pb-4">
        <Segmented options={tabs} value={tab} onChange={setTab} className="mb-4" />

        {loading ? (
          <CardSkeletonList count={3} />
        ) : (
          <div className="space-y-3">
            {tab === 'open' &&
              (openRequests.length ? (
                openRequests.map((r) => (
                  <RequestCard key={r.id} request={r} onClick={() => router.push(`/requests/${r.id}`)} />
                ))
              ) : (
                <EmptyState
                  icon={<TrophyIcon className="h-8 w-8" />}
                  title="Keine offenen Gesuche"
                  description="Erstelle ein Gesuch, um einen Gegner zu finden."
                  action={<Button onClick={() => router.push('/create')}>Gesuch erstellen</Button>}
                />
              ))}

            {tab === 'confirmed' &&
              (confirmed.length ? (
                confirmed.map((m) => (
                  <MatchCard key={m.id} match={m} onClick={() => router.push(`/matches/${m.id}`)} />
                ))
              ) : (
                <EmptyState icon={<TrophyIcon className="h-8 w-8" />} title="Noch keine bestätigten Spiele" />
              ))}

            {tab === 'past' &&
              (past.length ? (
                past.map((m) => (
                  <MatchCard key={m.id} match={m} onClick={() => router.push(`/matches/${m.id}`)} />
                ))
              ) : (
                <EmptyState icon={<TrophyIcon className="h-8 w-8" />} title="Noch keine vergangenen Spiele" />
              ))}

            {tab === 'cancelled' &&
              (cancelled.length ? (
                cancelled.map((m) => (
                  <MatchCard key={m.id} match={m} onClick={() => router.push(`/matches/${m.id}`)} />
                ))
              ) : (
                <EmptyState icon={<TrophyIcon className="h-8 w-8" />} title="Keine abgesagten Spiele" />
              ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function MatchesPage() {
  return (
    <Suspense fallback={<div className="px-4 pt-20"><CardSkeletonList count={3} /></div>}>
      <MatchesInner />
    </Suspense>
  );
}
